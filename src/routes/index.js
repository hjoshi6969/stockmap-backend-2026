const express  = require('express');
const router   = express.Router();
const products  = require('../controllers/productsController');
const locations = require('../controllers/locationsController');
const categories = require('../controllers/categoriesController');

// Products
router.get('/products/low-stock',            products.getLowStock);
router.get('/products/barcode/:barcode',     products.getByBarcode);
router.get('/products',                      products.getProducts);
router.get('/products/:id',                  products.getProductById);
router.post('/products',                     products.createProduct);
router.put('/products/:id',                  products.updateProduct);
router.delete('/products/:id',               products.deleteProduct);

// Locations
router.get('/locations/floors',              locations.getFloors);
router.get('/locations',                     locations.getLocations);
router.get('/locations/:id',                 locations.getLocationById);
router.post('/locations',                    locations.createLocation);
router.put('/locations/:id',                 locations.updateLocation);
router.delete('/locations/:id',              locations.deleteLocation);
router.post('/locations/assign',             locations.assignProduct);
router.delete('/locations/assign/:product_id/:location_id', locations.unassignProduct);

// Categories
router.get('/categories',                    categories.getCategories);
router.post('/categories',                   categories.createCategory);
router.put('/categories/:id',                categories.updateCategory);
router.delete('/categories/:id',             categories.deleteCategory);

module.exports = router;
