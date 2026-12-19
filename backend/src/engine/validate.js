import { SYSTEM_PARAMETERS, VALIDATION_LIMITS } from '../../../config/cloudwise.config.js';

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Validates and normalises a raw workload payload.
 * Never silently coerces impossible values (like negative RPS or strings) to valid numbers.
 */
export function validateWorkload(rawInput) {
  const errors = {};

  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return {
      ok: false,
      errors: { body: 'Request body must be a JSON object describing the workload.' },
      workload: null,
    };
  }

  const {
    users,
    hourlyRps,
    storageGb,
    dataOutGb,
    osControlRequired = false,
    dataOnCampus = false,
    sharedCommunity = false,
    templateId = null,
  } = rawInput;

  // Users
  if (!isFiniteNumber(users) || !Number.isInteger(users)) {
    errors.users = 'Number of users must be a whole number.';
  } else if (users < VALIDATION_LIMITS.users.min || users > VALIDATION_LIMITS.users.max) {
    errors.users = `Users must be between ${VALIDATION_LIMITS.users.min} and ${VALIDATION_LIMITS.users.max.toLocaleString('en-IN')}.`;
  }

  // 24-hour traffic curve
  if (!Array.isArray(hourlyRps)) {
    errors.hourlyRps = 'Traffic curve must be an array of exactly 24 numeric values (00:00–23:00).';
  } else if (hourlyRps.length !== SYSTEM_PARAMETERS.hoursPerDay) {
    errors.hourlyRps = `Traffic curve must contain exactly ${SYSTEM_PARAMETERS.hoursPerDay} hourly values (received ${hourlyRps.length}).`;
  } else {
    const invalidHours = [];
    for (let h = 0; h < hourlyRps.length; h += 1) {
      const value = hourlyRps[h];
      if (!isFiniteNumber(value) || value < VALIDATION_LIMITS.rps.min || value > VALIDATION_LIMITS.rps.max) {
        invalidHours.push(`${String(h).padStart(2, '0')}:00`);
      }
    }
    if (invalidHours.length > 0) {
      errors.hourlyRps = `Invalid req/s values at hour(s): ${invalidHours.slice(0, 6).join(', ')}${invalidHours.length > 6 ? '…' : ''}. Each hour must be between ${VALIDATION_LIMITS.rps.min} and ${VALIDATION_LIMITS.rps.max.toLocaleString('en-IN')}.`;
    }
  }

  // Storage GB
  if (!isFiniteNumber(storageGb)) {
    errors.storageGb = 'Storage (GB) must be a valid number.';
  } else if (storageGb < VALIDATION_LIMITS.storageGb.min || storageGb > VALIDATION_LIMITS.storageGb.max) {
    errors.storageGb = `Storage must be between ${VALIDATION_LIMITS.storageGb.min} and ${VALIDATION_LIMITS.storageGb.max.toLocaleString('en-IN')} GB.`;
  }

  // Data transfer out GB
  if (!isFiniteNumber(dataOutGb)) {
    errors.dataOutGb = 'Data transfer out (GB) must be a valid number.';
  } else if (dataOutGb < VALIDATION_LIMITS.dataOutGb.min || dataOutGb > VALIDATION_LIMITS.dataOutGb.max) {
    errors.dataOutGb = `Data transfer out must be between ${VALIDATION_LIMITS.dataOutGb.min} and ${VALIDATION_LIMITS.dataOutGb.max.toLocaleString('en-IN')} GB.`;
  }

  // Booleans
  if (typeof osControlRequired !== 'boolean') {
    errors.osControlRequired = 'OS-level control flag must be true or false.';
  }
  if (typeof dataOnCampus !== 'boolean') {
    errors.dataOnCampus = 'Data on campus flag must be true or false.';
  }
  if (typeof sharedCommunity !== 'boolean') {
    errors.sharedCommunity = 'Shared community flag must be true or false.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, workload: null };
  }

  return {
    ok: true,
    errors: {},
    workload: {
      users,
      hourlyRps: hourlyRps.map((v) => Number(v)),
      storageGb: Number(storageGb),
      dataOutGb: Number(dataOutGb),
      osControlRequired,
      dataOnCampus,
      sharedCommunity,
      templateId: typeof templateId === 'string' && templateId.length <= 64 ? templateId : null,
    },
  };
}

export function validateScenarioMeta(rawMeta) {
  const errors = {};
  const name = typeof rawMeta?.name === 'string' ? rawMeta.name.trim() : '';
  const description = typeof rawMeta?.description === 'string' ? rawMeta.description.trim() : '';

  if (name.length < VALIDATION_LIMITS.scenarioName.min || name.length > VALIDATION_LIMITS.scenarioName.max) {
    errors.name = `Scenario name must be between ${VALIDATION_LIMITS.scenarioName.min} and ${VALIDATION_LIMITS.scenarioName.max} characters.`;
  }

  if (description.length > VALIDATION_LIMITS.scenarioDescription.max) {
    errors.description = `Description must be ${VALIDATION_LIMITS.scenarioDescription.max} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, meta: null };
  }

  return { ok: true, errors: {}, meta: { name, description } };
}
