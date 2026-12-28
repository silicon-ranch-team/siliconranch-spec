// Minimum Node version for SRSP. Kept in step with "engines" in package.json.
// Written in old JavaScript on purpose: it must run, and print a clear message,
// on Node versions too old for the rest of SRSP.
var MIN_NODE_MAJOR = 22;

function majorOf(version) {
  var match = /^v?(\d+)\./.exec(String(version || ''));
  return match ? parseInt(match[1], 10) : NaN;
}

// True when `version` (for example "22.1.0" or "v24.0.0") is MIN_NODE_MAJOR or newer.
function isSupported(version, min) {
  var major = majorOf(version);
  return !isNaN(major) && major >= (min || MIN_NODE_MAJOR);
}

// The message to print when `version` is too old, or null when it is supported.
function unsupportedMessage(version) {
  if (isSupported(version)) return null;
  return 'SRSP needs Node ' + MIN_NODE_MAJOR + ' or newer. You have Node ' + version + '.';
}

module.exports = { MIN_NODE_MAJOR: MIN_NODE_MAJOR, isSupported: isSupported, unsupportedMessage: unsupportedMessage };
