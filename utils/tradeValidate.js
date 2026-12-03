const { nonNegative, oneOf } = require('./inputValidate');

const PAY_METHODS = ['Cash', 'JazzCash', 'EasyPaisa', 'Bank Transfer'];
const WS_PAY_METHODS = ['Cash', 'Bank Transfer', 'JazzCash', 'EasyPaisa'];

function billDiscount(body) {
    const discount = nonNegative(body.discount, 'Discount');
    const discountType = String(body.discountType || 'amount') === 'percent' ? 'percent' : 'amount';
    if (discountType === 'percent' && discount > 100) {
        const error = new Error('Percent discount cannot exceed 100.');
        error.status = 400;
        throw error;
    }
    return { discount, discountType };
}

function retailBillFields(body) {
    const money = billDiscount(body);
    return {
        ...money,
        paymentMethod: oneOf(body.paymentMethod || 'Cash', PAY_METHODS, 'payment method')
    };
}

function wholesaleOrderFields(body) {
    const money = billDiscount(body);
    return {
        ...money,
        paymentMethod: oneOf(body.paymentMethod || 'Cash', WS_PAY_METHODS, 'payment method')
    };
}

module.exports = { PAY_METHODS, WS_PAY_METHODS, retailBillFields, wholesaleOrderFields };
