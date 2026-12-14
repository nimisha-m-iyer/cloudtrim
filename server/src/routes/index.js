const router = require('express').Router();
const resources = require('../controllers/resourceController');
const stats = require('../controllers/statsController');
const validate = require('../middleware/validate');
const { resourceSchema } = require('../validators/resourceSchema');

router.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

router.get('/stats/summary', stats.summary);

router.route('/resources').get(resources.list).post(validate(resourceSchema), resources.create);
router
  .route('/resources/:id')
  .get(resources.getOne)
  .put(validate(resourceSchema), resources.update)
  .delete(resources.remove);
router.patch('/resources/:id/dismiss', resources.toggleDismiss);

module.exports = router;