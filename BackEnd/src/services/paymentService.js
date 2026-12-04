const crypto = require("crypto");
const querystring = require("qs");
const moment = require("moment");
const axios = require("axios");

function sortObject(obj) {
  let sorted = {};
  let str = [];
  let key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();
  for (key = 0; key < str.length; key++) {
    sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
  }
  return sorted;
}

const verifyVNPayReturn = (vnpParams) => {
  const secureHash = vnpParams.vnp_SecureHash;

  delete vnpParams.vnp_SecureHash;
  delete vnpParams.vnp_SecureHashType;

  const sortedParams = sortObject(vnpParams);

  const signData = querystring.stringify(
    sortedParams,
    { encode: false }
  );

  const hmac = crypto.createHmac(
    "sha512",
    (process.env.VNP_HASHSECRET || "1WGCCFFCQXYNFXWFUHK6N8D80CNKFEL0").trim()
  );

  const signed = hmac
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");

  return secureHash === signed;
};

const createVNPayUrl = (order, req) => {
  let date = new Date();
  let createDate = moment(date).format("YYYYMMDDHHmmss");

  let ipAddr = req.headers["x-forwarded-for"] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.connection.socket.remoteAddress;
  if (ipAddr === "::1" || ipAddr === "::ffff:127.0.0.1") {
    ipAddr = "127.0.0.1";
  }

  let tmnCode = (process.env.VNP_TMNCODE || "5H238ERN").trim();
  let secretKey = (process.env.VNP_HASHSECRET || "1WGCCFFCQXYNFXWFUHK6N8D80CNKFEL0").trim();
  let vnpUrl = (process.env.VNP_URL || "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html").trim();
  let returnUrl = (process.env.VNP_RETURN_URL || `http://${req.headers.host}/api/v1/orders/vnpay_return`).trim();

  let orderId = order._id.toString();
  let amount = order.finalPrice;
  let bankCode = req.body.bankCode || "";

  let locale = req.body.language || "vn";
  let currCode = "VND";
  let vnp_Params = {};
  vnp_Params["vnp_Version"] = "2.1.0";
  vnp_Params["vnp_Command"] = "pay";
  vnp_Params["vnp_TmnCode"] = tmnCode;
  vnp_Params["vnp_Locale"] = locale;
  vnp_Params["vnp_CurrCode"] = currCode;
  vnp_Params["vnp_TxnRef"] = orderId;
  vnp_Params["vnp_OrderInfo"] = "Thanh_toan_don_hang_" + orderId;
  vnp_Params["vnp_OrderType"] = "other";
  vnp_Params["vnp_Amount"] = Math.round(Number(amount) * 100);
  vnp_Params["vnp_ReturnUrl"] = returnUrl;
  vnp_Params["vnp_IpAddr"] = ipAddr;
  vnp_Params["vnp_CreateDate"] = createDate;
  if (bankCode !== null && bankCode !== "") {
    vnp_Params["vnp_BankCode"] = bankCode;
  }

  vnp_Params = sortObject(vnp_Params);

  let signData = querystring.stringify(vnp_Params, { encode: false });
  let hmac = crypto.createHmac("sha512", secretKey);
  let signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");
  vnp_Params["vnp_SecureHash"] = signed;
  vnpUrl += "?" + querystring.stringify(vnp_Params, { encode: false });
  return vnpUrl;
};

module.exports = {
  createVNPayUrl,
  sortObject,
  verifyVNPayReturn
};