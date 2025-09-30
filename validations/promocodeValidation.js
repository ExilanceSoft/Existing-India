// ✅ FILE: validations/promocodeValidation.js

const Joi = require("joi");

exports.promocodeSchema = Joi.object({
  eventId: Joi.string().required(),
  ticketTypeId: Joi.string().required(),
  promocode: Joi.string().required(),
  quantity: Joi.number().min(1).required()
});