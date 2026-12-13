/**
 * Validate npm lockfile v3 against the package manifest.
 * npm stores runtime, development and optional direct dependencies in separate
 * root sections; this helper intentionally validates those sections separately.
 */
export function validateNpmLockfile(lock, packageJson) {
  if (!lock || typeof lock !== 'object') {
    return { valid: false, reason: 'lockfile_not_object' };
  }

  if (lock.lockfileVersion !== 3) {
    return {
      valid: false,
      reason: 'unsupported_lockfile_version',
      lockfileVersion: lock.lockfileVersion ?? null,
    };
  }

  const rootPackage = lock.packages?.[''];
  if (!rootPackage || typeof rootPackage !== 'object') {
    return { valid: false, reason: 'root_package_missing' };
  }

  const expectedRoot = {
    dependencies: packageJson.dependencies ?? {},
    devDependencies: packageJson.devDependencies ?? {},
    optionalDependencies: packageJson.optionalDependencies ?? {},
  };
  const missingRootDependencies = [];
  const unexpectedRootDependencies = [];

  for (const [section, expected] of Object.entries(expectedRoot)) {
    const actual = rootPackage[section] ?? {};
    for (const [name, version] of Object.entries(expected)) {
      if (actual[name] !== version) missingRootDependencies.push(`${section}:${name}`);
    }
    for (const name of Object.keys(actual)) {
      if (!(name in expected)) unexpectedRootDependencies.push(`${section}:${name}`);
    }
  }

  const directDependencies = {
    ...expectedRoot.dependencies,
    ...expectedRoot.devDependencies,
    ...expectedRoot.optionalDependencies,
  };
  const missingPackageEntries = [];
  const mismatchedPackageVersions = [];

  for (const [name, version] of Object.entries(directDependencies)) {
    const entry = lock.packages?.[`node_modules/${name}`];
    if (!entry) {
      missingPackageEntries.push(name);
      continue;
    }
    if (entry.version !== version) {
      mismatchedPackageVersions.push({ name, expected: version, actual: entry.version ?? null });
    }
  }

  const packageName = packageJson.name ?? null;
  const packageVersion = packageJson.version ?? null;
  const identityMatches = (!packageName || (lock.name === packageName && rootPackage.name === packageName))
    && (!packageVersion || (lock.version === packageVersion && rootPackage.version === packageVersion));

  const valid = missingRootDependencies.length === 0
    && unexpectedRootDependencies.length === 0
    && missingPackageEntries.length === 0
    && mismatchedPackageVersions.length === 0
    && identityMatches;

  return {
    valid,
    reason: valid ? null : 'lockfile_package_manifest_mismatch',
    lockfileVersion: lock.lockfileVersion,
    packageName: lock.name ?? null,
    packageVersion: lock.version ?? null,
    missingRootDependencies,
    unexpectedRootDependencies,
    missingPackageEntries,
    mismatchedPackageVersions,
    identityMatches,
  };
}
