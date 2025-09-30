const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/review.Controller");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");

router.get("/",authenticate,reviewController.getAllReview);
router.get("/:id",authenticate,reviewController.getReviewById);
router.post("/",authenticate,reviewController.createReview);
router.put("/:id",authenticate,reviewController.updateReview);
router.delete("/:id",authenticate,reviewController.deleteReview);

module.exports = router;

