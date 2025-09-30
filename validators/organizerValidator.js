const Joi = require("joi");

const nameRegex = /^[A-Za-z]{2,15}$/; // Only letters, 2 to 15 chars

exports.organizerRegistrationSchema = Joi.object({
  firstName: Joi.string()
    .pattern(nameRegex)
    .required()
    .messages({
      "string.pattern.base": "First name must be 2-15 letters only",
      "any.required": "First name is required"
    }),

  lastName: Joi.string()
    .pattern(nameRegex)
    .required()
    .messages({
      "string.pattern.base": "Last name must be 2-15 letters only",
      "any.required": "Last name is required"
    }),

  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).required().messages({
    "string.pattern.base": "Invalid Indian mobile number"
  }),

  password: Joi.string().min(6).max(20).required(),

  dateOfBirth: Joi.date().optional(),

  organizationName: Joi.string().min(3).required(),
  description: Joi.string().allow(""),

  contactEmail: Joi.string().email().required(),
  contactPhone: Joi.string().pattern(/^[6-9]\d{9}$/).required(),

  website: Joi.string().uri().allow(""),
  facebook: Joi.string().uri().allow(""),
  twitter: Joi.string().uri().allow(""),
  instagram: Joi.string().uri().allow(""),

  street: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  pincode: Joi.string().length(6).required(),
  country: Joi.string().required(),

  primaryColor: Joi.string().allow(""),
  secondaryColor: Joi.string().allow(""),

  accountHolderName: Joi.string().required(),
  accountNumber: Joi.string().required(),
  routingNumber: Joi.string().required(),
  paymentProcessorId: Joi.string().allow(""),

  autoApproveRefunds: Joi.string().valid("true", "false"),
  defaultRefundPolicy: Joi.string(),
  timezone: Joi.string()
});
