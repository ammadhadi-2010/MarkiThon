function fail(message) {
    const error = new Error(message);
    error.status = 400;
    return error;
}

function requiredText(value, label, min) {
    const text = String(value == null ? '' : value).trim();
    if (text.length < (min || 1)) throw fail(label + ' is required.');
    return text;
}

function nonNegative(value, label) {
    if (value === undefined || value === null || value === '') return 0;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw fail(label + ' must be zero or greater.');
    return n;
}

function positiveNumber(value, label) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) throw fail(label + ' must be greater than zero.');
    return n;
}

function oneOf(value, list, label) {
    if (value === undefined || value === null || value === '') return list[0];
    const raw = String(value);
    if (!list.includes(raw)) throw fail('Choose a valid ' + label + '.');
    return raw;
}

function sendValidateError(res, error) {
    const status = error && error.status ? error.status : 400;
    return res.status(status).json({ message: error.message || 'Invalid input.' });
}

module.exports = {
    fail,
    requiredText,
    nonNegative,
    positiveNumber,
    oneOf,
    sendValidateError
};
