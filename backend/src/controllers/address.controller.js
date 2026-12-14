import addressService from '../services/address.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const addAddress = asyncHandler(async (req, res) => {
  const address = await addressService.addAddress(req.user._id, req.body);
  return res.status(201).json(new ApiResponse(201, address, 'Address added successfully'));
});

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await addressService.getUserAddresses(req.user._id);
  return res.status(200).json(new ApiResponse(200, addresses, 'Addresses fetched successfully'));
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await addressService.updateAddress(req.params.id, req.user._id, req.body);
  return res.status(200).json(new ApiResponse(200, address, 'Address updated successfully'));
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await addressService.deleteAddress(req.params.id, req.user._id);
  return res.status(200).json(new ApiResponse(200, null, 'Address deleted successfully'));
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await addressService.setDefaultAddress(req.params.id, req.user._id);
  return res.status(200).json(new ApiResponse(200, address, 'Default address set successfully'));
});

// In-memory LRU-style cache for reverse geocoding to strictly observe OSM / Nominatim fair usage
const geocodeCache = new Map();

export const reverseGeocode = asyncHandler(async (req, res) => {
  const { lat, lng, lon } = req.query;
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng || lon);

  if (isNaN(latitude) || isNaN(longitude)) {
    return res.status(400).json(new ApiResponse(400, null, 'Valid lat and lng query parameters required'));
  }

  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  if (geocodeCache.has(cacheKey)) {
    const cached = geocodeCache.get(cacheKey);
    if (Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) {
      return res.status(200).json(new ApiResponse(200, cached.data, 'Reverse geocode resolved from cache'));
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'SakshiClothing-Geocode-Proxy/1.0.3 (concierge@sakshiclothing.store)'
      }
    });

    if (!response.ok) {
      return res.status(200).json(new ApiResponse(200, {
        address: '',
        city: '',
        state: '',
        zip: '',
        country: 'India',
        coordinates: { lat: latitude, lng: longitude }
      }, 'Geocode service busy; enter details manually'));
    }

    const data = await response.json();
    const addr = data.address || {};
    const streetParts = [];
    if (addr.house_number) streetParts.push(addr.house_number);
    if (addr.road) streetParts.push(addr.road);
    if (addr.suburb) streetParts.push(addr.suburb);
    const street = streetParts.join(', ') || (data.display_name ? data.display_name.split(',')[0] : '');

    const result = {
      address: street,
      city: addr.city || addr.town || addr.village || addr.county || '',
      state: addr.state || '',
      zip: addr.postcode || '',
      country: addr.country || 'India',
      coordinates: { lat: latitude, lng: longitude }
    };

    geocodeCache.set(cacheKey, { timestamp: Date.now(), data: result });
    return res.status(200).json(new ApiResponse(200, result, 'Reverse geocode resolved'));
  } catch (err) {
    return res.status(200).json(new ApiResponse(200, {
      address: '',
      city: '',
      state: '',
      zip: '',
      country: 'India',
      coordinates: { lat: latitude, lng: longitude }
    }, 'Geocode proxy fallback'));
  }
});
