'use strict';

// This file contains no Firefox APIs. It is also loaded by the Node tests.
const NORMAL_VOLUME = 100;
const MAX_VOLUME = 300;

function isVolume(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_VOLUME;
}

function host(url) {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    return parsed.hostname.replace(/\.$/, '');
  } catch {
    return '';
  }
}

function isRuleHost(name) {
  if (typeof name !== 'string' || name.length === 0 || name.length > 253) return false;
  if (host('https://' + name) !== name) return false;
  // URL already validated bracketed IPv6 addresses and normalized IDNs.
  if (name.startsWith('[')) return true;
  return name.split('.').every((label) => /^[a-z0-9_-]{1,63}$/.test(label));
}

// Parse pasted URLs in the settings page. Only the canonical hostname leaves it.
function parseRuleHost(input) {
  const raw = input.trim();
  const explicit = /^https?:\/\//i.test(raw);
  const authority = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
  if (
    !authority ||
    /[\s\\]/.test(raw) ||
    /[*@%]/.test(authority) ||
    authority.endsWith(':') ||
    (!explicit && raw.includes('://'))
  )
    return '';
  const name = host(explicit ? raw : 'https://' + raw);
  return isRuleHost(name) ? name : '';
}

function resolveVolume(site, override, hostname) {
  const tab = override?.name === hostname ? override.value : undefined;
  // Zero is a valid override, including when a site is boosted.
  return { site, tab, value: tab ?? site ?? NORMAL_VOLUME };
}
