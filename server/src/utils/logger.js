const isProduction = process.env.NODE_ENV === "production";

const formatArgs = (level, args) => {
  const timestamp = new Date().toISOString();
  return [`[${timestamp}] [${level}]`, ...args];
};

const logger = {
  info: (...args) => console.log(...formatArgs("INFO", args)),
  warn: (...args) => console.warn(...formatArgs("WARN", args)),
  error: (...args) => console.error(...formatArgs("ERROR", args)),
  debug: (...args) => {
    if (!isProduction) {
      console.log(...formatArgs("DEBUG", args));
    }
  },
};

module.exports = logger;

