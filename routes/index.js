import { Router } from 'express';
import axios from 'axios';

// Create a new Router object
const router = Router();

// A cache to store the filter lists (categories, glasses, ingredients) to avoid repeated API calls
let filterCache = {};

// Function to fetch the filter lists from the CocktailDB API and populate the cache
const populateFilterCache = async () => {
    try {
        // Define the API endpoints for fetching the lists of categories, glasses, and ingredients
        const listEndpoints = [
            'https://www.thecocktaildb.com/api/json/v1/1/list.php?c=list',
            'https://www.thecocktaildb.com/api/json/v1/1/list.php?g=list',
            'https://www.thecocktaildb.com/api/json/v1/1/list.php?i=list'
        ];

        // Use Promise.all to fetch all lists concurrently
        const [categories, glasses, ingredients] = await Promise.all(
            listEndpoints.map(endpoint => axios.get(endpoint).then(response => response.data.drinks))
        );

        // Populate the cache with the fetched and mapped data
        filterCache = {
            categories: categories.map(c => c.strCategory),
            glasses: glasses.map(g => g.strGlass),
            ingredients: ingredients.map(i => i.strIngredient1)
        };
    } catch (error) {
        // Log an error message if fetching the filter lists fails
        console.error('Failed to populate filter cache. This may be due to an issue with the CocktailDB API. The application will continue to run, but filtering options will be unavailable.', error);
        // If an error occurs, init the cache with empty arrays to prevent the application from crashing
        filterCache = { categories: [], glasses: [], ingredients: [] };
    }
};

// Populate the filter cache when the server starts
populateFilterCache();

// Helper function to get the filter lists from the cache
const getFilterLists = () => {
    return filterCache;
};

// Define the route for the homepage
router.get('/', (req, res) => {
    // Get the filter lists from the cache
    const filters = getFilterLists();
    // If the cache is empty render the page with an error message
    if (filters.categories.length === 0) {
        return res.render('index', { 
            cocktails: null, 
            cocktail: null, 
            error: 'Could not load filter options. Please try again later.', 
            categories: [], 
            glasses: [], 
            ingredients: [],
            selectedValue: null
        });
    }
    // Render the index page with the filter lists
    res.render('index', { 
        cocktails: null, 
        cocktail: null, 
        error: null, 
        ...filters,
        selectedValue: null
    });
});

// Define the route for fetching a random cocktail
router.get('/random-cocktail', async (req, res) => {
  // The API endpoint for a random cocktail
  const apiUrl = 'https://www.thecocktaildb.com/api/json/v1/1/random.php';
  // Get the filter lists from the cache
  const filters = getFilterLists();

  try {
    // Fetch a random cocktail from the API
    const response = await axios.get(apiUrl);
    const cocktail = response.data.drinks[0];
    // Render the page with the random cocktail and the filter lists
    res.render('index', { cocktails: null, cocktail, error: null, ...filters, selectedValue: null });
  } catch (error) {
    // Render the page with an error message
    res.render('index', { cocktails: null, cocktail: null, error: 'Could not retrieve a random cocktail. Please try again.', ...filters, selectedValue: null });
  }
});

// Define the route for searching for cocktails by name
router.post('/search', async (req, res) => {
  // Trim whitespace from the search
  const name = req.body.name.trim();
  // Get the filter lists from the cache
  const filters = getFilterLists();

  // If the search query is empty, render the page with an error message
  if (!name) {
    return res.render('index', { cocktails: null, cocktail: null, error: 'Please enter a cocktail name to search.', ...filters, selectedValue: null });
  }

  // The API endpoint for searching by name
  const apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${name}`;

  try {
    // Fetch cocktails from the API based on the search query
    const response = await axios.get(apiUrl);
    const cocktails = response.data.drinks;
    // If cocktails are found, render the page with the list of cocktails
    if (cocktails) {
      res.render('index', { cocktails, cocktail: null, error: null, ...filters, selectedValue: null });
    } else {
      // If no cocktails are found, render the page with a specific error message
      res.render('index', { cocktails: null, cocktail: null, error: `No cocktails found for "${name}".`, ...filters, selectedValue: null });
    }
  } catch (error) {
    // If an error occurs, render the page with a generic error message
    res.render('index', { cocktails: null, cocktail: null, error: 'An error occurred while searching for cocktails.', ...filters, selectedValue: null });
  }
});

// Define the route for filtering cocktails
router.post('/filter', async (req, res) => {
  let apiUrl;
  let filterType = '';
  let selectedValue = '';

  // Determine the filter type and value from the request body
  if (req.body.ingredient) {
    filterType = 'ingredient';
    selectedValue = req.body.ingredient;
    apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/filter.php?i=${selectedValue}`;
  } else if (req.body.category) {
    filterType = 'category';
    selectedValue = req.body.category;
    apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/filter.php?c=${selectedValue}`;
  } else if (req.body.glass) {
    filterType = 'glass';
    selectedValue = req.body.glass;
    apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/filter.php?g=${selectedValue}`;
  }

  // Get the filter lists from the cache
  const filters = getFilterLists();

  try {
    // Fetch cocktails from the API based on the selected filter
    const response = await axios.get(apiUrl);
    const cocktails = response.data.drinks;
    // If cocktails are found, render the page with the list of cocktails and the selected filter value
    if (cocktails) {
      res.render('index', { cocktails, cocktail: null, error: null, ...filters, selectedValue });
    } else {
      // If no cocktails are found, render the page with a specific error message
      res.render('index', { cocktails: null, cocktail: null, error: `No cocktails found for the selected ${filterType}.`, ...filters, selectedValue });
    }
  } catch (error) {
    // If an error occurs, render the page with a generic error message
    res.render('index', { cocktails: null, cocktail: null, error: 'An error occurred while filtering cocktails.', ...filters, selectedValue });
  }
});

// Define the route for getting a single cocktail by its ID
router.get('/cocktail/:id', async (req, res) => {
  // Get the cocktail ID from the request parameters
  const id = req.params.id;
  // The API endpoint for looking up a cocktail by ID
  const apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/lookup.php?i=${id}`;
  // Get the filter lists from the cache
  const filters = getFilterLists();

  try {
    // Fetch the cocktail details from the API
    const response = await axios.get(apiUrl);
    const cocktail = response.data.drinks[0];
    // Render the page with the cocktail details
    res.render('index', { cocktails: null, cocktail, error: null, ...filters, selectedValue: null });
  } catch (error) {
    // If an error occurs, render the page with an error message
    res.render('index', { cocktails: null, cocktail: null, error: 'Could not retrieve cocktail details.', ...filters, selectedValue: null });
  }
});

export default router;