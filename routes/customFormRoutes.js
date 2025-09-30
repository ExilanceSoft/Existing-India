// routes/customFormRoutes.js
const express = require("express");
const router = express.Router();
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const multer = require("multer");
const upload = multer(); 
const customFormController = require("../controllers/customFormController");
/**
 * @swagger
 * /api/forms:
 *   post:
 *     tags: [Custom Forms]
 *     summary: Create runner registration form
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CustomFormCreate'
 *     responses:
 *       201:
 *         description: Form created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CustomForm'
 */
router.post(
  "/",
  authenticate,
  allowRoles("organizer"),
  upload.none(),
  customFormController.createForm
);
/**
 * @swagger
 * /api/forms:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get all marathon forms
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of forms
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/CustomForm'
 */
router.get("/", authenticate, customFormController.getFormsByOrganizer);
/**
 * @swagger
 * /api/forms/{formId}:
 *   put:
 *     tags: [Custom Forms]
 *     summary: Update runner form
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CustomFormUpdate'
 *     responses:
 *       200:
 *         description: Form updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CustomForm'
 */
router.put(
  "/:formId",
  authenticate,
  allowRoles("organizer"),
  upload.none(),
  customFormController.updateForm
);

/**
 * @swagger
 * /api/forms/{formId}:
 *   delete:
 *     tags: [Custom Forms]
 *     summary: Delete runner form
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Form deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Form deleted successfully
 */
router.delete("/:formId", authenticate, allowRoles("organizer"), customFormController.deleteForm);

/**
 * @swagger
 * /api/forms/event/{eventId}:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get custom forms by event ID
 *     description: Fetches all custom registration/survey forms associated with a specific event.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         description: The ID of the event to fetch forms for.
 *         schema:
 *           type: string
 *           example: 64f312e214a9436e256a7bb2
 *     responses:
 *       200:
 *         description: List of custom forms for the given event
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 forms:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CustomForm'
 *       400:
 *         description: Missing or invalid event ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized (token missing or invalid)
 *       403:
 *         description: Access denied (not an organizer)
 *       500:
 *         description: Server error
 */
router.get(
  "/event/:eventId",
  authenticate,
  allowRoles("organizer"),
  customFormController.getFormsByEventId
);

// Admin Routes

/**
 * @swagger
 * /api/forms/admin:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get all custom forms (Admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all custom forms
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   example: 5
 *                 forms:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CustomForm'
 */
router.get(
  "/admin",
  authenticate,
  allowRoles("admin"),
  customFormController.adminGetAllForms
);

/**
 * @swagger
 * /api/forms/admin/organizer/{organizerId}:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get custom forms by organizer ID (Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of forms for given organizer
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   example: 3
 *                 forms:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CustomForm'
 */
router.get(
  "/admin/organizer/:organizerId",
  authenticate,
  allowRoles("admin"),
  customFormController.adminGetFormsByOrganizer
);

/**
 * @swagger
 * /api/forms/admin/event/{eventId}:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get custom forms by event ID (Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of forms for given event
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 forms:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CustomForm'
 */
router.get(
  "/admin/event/:eventId",
  authenticate,
  allowRoles("admin"),
  customFormController.adminGetFormsByEvent
);

/**
 * @swagger
 * /api/forms/admin/{formId}:
 *   get:
 *     tags: [Custom Forms]
 *     summary: Get custom form by ID (Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Form details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CustomForm'
 *       404:
 *         description: Form not found
 */
router.get(
  "/admin/:formId",
  authenticate,
  allowRoles("admin"),
  customFormController.adminGetFormById
);

/**
 * @swagger
 * /api/forms/admin/{formId}:
 *   put:
 *     tags: [Custom Forms]
 *     summary: Update custom form by ID (Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CustomFormUpdate'
 *     responses:
 *       200:
 *         description: Form updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CustomForm'
 */
router.put(
  "/admin/:formId",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  customFormController.adminUpdateForm
);

/**
 * @swagger
 * /api/forms/admin/{formId}:
 *   delete:
 *     tags: [Custom Forms]
 *     summary: Delete custom form by ID (Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Form deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Form deleted successfully
 *       404:
 *         description: Form not found
 */
router.delete(
  "/admin/:formId",
  authenticate,
  allowRoles("admin"),
  customFormController.adminDeleteForm
);

module.exports = router;