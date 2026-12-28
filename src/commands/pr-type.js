const { classifyTarget, isFinalBranch, readPrTarget } = require('../branch-rules');

const USAGE = 'Usage: srsp pr-type <target> [--source <branch>] [--dev <branch>]';

function parseArgs(args) {
  const options = { target: null, source: null, dev: null };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--source' || arg === '--dev') {
      const value = args[++i];
      if (!value || value.startsWith('-')) throw new Error(`Missing value for ${arg}.\n${USAGE}`);
      options[arg.slice(2)] = value;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}\n${USAGE}`);
    } else if (!options.target) {
      options.target = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}\n${USAGE}`);
    }
  }
  if (!options.target) throw new Error(`Missing target branch.\n${USAGE}`);
  return options;
}

function prType(args, { cwd }) {
  let options;
  try {
    options = parseArgs(args);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const dev = options.dev || readPrTarget(cwd) || null;
  const type = classifyTarget(options.target, { dev });
  console.log(type);
  if (type === 'partial') {
    console.log(`last: ${isFinalBranch(options.source) ? 'yes' : 'ask'}`);
  }
}

module.exports = { prType, parseArgs };
