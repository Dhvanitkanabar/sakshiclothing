/**
 * High-Reliability Offline Indian PIN Code Lookup Engine
 * Maps 6-digit Indian Postal Index Numbers (PIN) to District/City and State
 * using postal prefix cluster tables. Works 100% offline with zero external network dependency.
 */

export interface PincodeInfo {
  city: string;
  state: string;
  district?: string;
  lat?: number;
  lng?: number;
}

// 3-digit prefix district mapping for major hubs and standard postal clusters
const THREE_DIGIT_DISTRICTS: Record<string, { city: string; state: string }> = {
  // Gujarat
  '395': { city: 'Surat', state: 'Gujarat' },
  '394': { city: 'Surat (Rural)', state: 'Gujarat' },
  '380': { city: 'Ahmedabad', state: 'Gujarat' },
  '382': { city: 'Gandhinagar', state: 'Gujarat' },
  '390': { city: 'Vadodara', state: 'Gujarat' },
  '360': { city: 'Rajkot', state: 'Gujarat' },
  '361': { city: 'Jamnagar', state: 'Gujarat' },
  '364': { city: 'Bhavnagar', state: 'Gujarat' },
  '396': { city: 'Valsad / Vapi', state: 'Gujarat' },
  '392': { city: 'Bharuch', state: 'Gujarat' },
  '391': { city: 'Anand', state: 'Gujarat' },
  '388': { city: 'Anand', state: 'Gujarat' },
  '370': { city: 'Kutch / Bhuj', state: 'Gujarat' },

  // Maharashtra
  '400': { city: 'Mumbai', state: 'Maharashtra' },
  '401': { city: 'Thane / Palghar', state: 'Maharashtra' },
  '410': { city: 'Raigad / Lonavala', state: 'Maharashtra' },
  '411': { city: 'Pune', state: 'Maharashtra' },
  '412': { city: 'Pune (Rural)', state: 'Maharashtra' },
  '414': { city: 'Ahmednagar', state: 'Maharashtra' },
  '415': { city: 'Satara', state: 'Maharashtra' },
  '416': { city: 'Kolhapur', state: 'Maharashtra' },
  '421': { city: 'Kalyan / Dombivli', state: 'Maharashtra' },
  '422': { city: 'Nashik', state: 'Maharashtra' },
  '431': { city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra' },
  '440': { city: 'Nagpur', state: 'Maharashtra' },
  '444': { city: 'Amravati', state: 'Maharashtra' },
  '403': { city: 'Panaji', state: 'Goa' },

  // Delhi NCR
  '110': { city: 'New Delhi', state: 'Delhi' },
  '121': { city: 'Faridabad', state: 'Haryana' },
  '122': { city: 'Gurugram', state: 'Haryana' },
  '201': { city: 'Noida / Ghaziabad', state: 'Uttar Pradesh' },

  // Karnataka
  '560': { city: 'Bengaluru', state: 'Karnataka' },
  '561': { city: 'Bengaluru (Rural)', state: 'Karnataka' },
  '570': { city: 'Mysuru', state: 'Karnataka' },
  '575': { city: 'Mangaluru', state: 'Karnataka' },
  '580': { city: 'Hubballi / Dharwad', state: 'Karnataka' },
  '590': { city: 'Belagavi', state: 'Karnataka' },

  // Tamil Nadu
  '600': { city: 'Chennai', state: 'Tamil Nadu' },
  '601': { city: 'Kanchipuram / Tiruvallur', state: 'Tamil Nadu' },
  '641': { city: 'Coimbatore', state: 'Tamil Nadu' },
  '625': { city: 'Madurai', state: 'Tamil Nadu' },
  '620': { city: 'Tiruchirappalli', state: 'Tamil Nadu' },
  '636': { city: 'Salem', state: 'Tamil Nadu' },

  // Telangana & Andhra Pradesh
  '500': { city: 'Hyderabad', state: 'Telangana' },
  '501': { city: 'Ranga Reddy', state: 'Telangana' },
  '502': { city: 'Medak / Sangareddy', state: 'Telangana' },
  '506': { city: 'Warangal', state: 'Telangana' },
  '530': { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  '520': { city: 'Vijayawada', state: 'Andhra Pradesh' },
  '522': { city: 'Guntur', state: 'Andhra Pradesh' },

  // Rajasthan
  '302': { city: 'Jaipur', state: 'Rajasthan' },
  '303': { city: 'Jaipur (Rural)', state: 'Rajasthan' },
  '342': { city: 'Jodhpur', state: 'Rajasthan' },
  '313': { city: 'Udaipur', state: 'Rajasthan' },
  '305': { city: 'Ajmer', state: 'Rajasthan' },
  '324': { city: 'Kota', state: 'Rajasthan' },

  // West Bengal
  '700': { city: 'Kolkata', state: 'West Bengal' },
  '711': { city: 'Howrah', state: 'West Bengal' },
  '734': { city: 'Siliguri / Darjeeling', state: 'West Bengal' },

  // Kerala
  '682': { city: 'Kochi / Ernakulam', state: 'Kerala' },
  '695': { city: 'Thiruvananthapuram', state: 'Kerala' },
  '673': { city: 'Kozhikode', state: 'Kerala' },

  // Madhya Pradesh
  '452': { city: 'Indore', state: 'Madhya Pradesh' },
  '462': { city: 'Bhopal', state: 'Madhya Pradesh' },
  '482': { city: 'Jabalpur', state: 'Madhya Pradesh' },
  '474': { city: 'Gwalior', state: 'Madhya Pradesh' },

  // Uttar Pradesh
  '226': { city: 'Lucknow', state: 'Uttar Pradesh' },
  '208': { city: 'Kanpur', state: 'Uttar Pradesh' },
  '221': { city: 'Varanasi', state: 'Uttar Pradesh' },
  '282': { city: 'Agra', state: 'Uttar Pradesh' },
  '211': { city: 'Prayagraj', state: 'Uttar Pradesh' },

  // Punjab & Chandigarh
  '160': { city: 'Chandigarh', state: 'Chandigarh' },
  '141': { city: 'Ludhiana', state: 'Punjab' },
  '143': { city: 'Amritsar', state: 'Punjab' },
  '144': { city: 'Jalandhar', state: 'Punjab' },

  // Bihar
  '800': { city: 'Patna', state: 'Bihar' },
  '842': { city: 'Muzaffarpur', state: 'Bihar' },
  '823': { city: 'Gaya', state: 'Bihar' },

  // Odisha
  '751': { city: 'Bhubaneswar', state: 'Odisha' },
  '753': { city: 'Cuttack', state: 'Odisha' },

  // Assam
  '781': { city: 'Guwahati', state: 'Assam' }
};

// 2-digit fallback state mapping
const TWO_DIGIT_STATES: Record<string, string> = {
  '11': 'Delhi',
  '12': 'Haryana',
  '13': 'Haryana',
  '14': 'Punjab',
  '15': 'Punjab',
  '16': 'Chandigarh',
  '17': 'Himachal Pradesh',
  '18': 'Jammu & Kashmir',
  '19': 'Jammu & Kashmir',
  '20': 'Uttar Pradesh',
  '21': 'Uttar Pradesh',
  '22': 'Uttar Pradesh',
  '23': 'Uttar Pradesh',
  '24': 'Uttar Pradesh',
  '25': 'Uttar Pradesh',
  '26': 'Uttarakhand',
  '27': 'Uttar Pradesh',
  '28': 'Uttar Pradesh',
  '30': 'Rajasthan',
  '31': 'Rajasthan',
  '32': 'Rajasthan',
  '33': 'Rajasthan',
  '34': 'Rajasthan',
  '36': 'Gujarat',
  '37': 'Gujarat',
  '38': 'Gujarat',
  '39': 'Gujarat',
  '40': 'Maharashtra',
  '41': 'Maharashtra',
  '42': 'Maharashtra',
  '43': 'Maharashtra',
  '44': 'Maharashtra',
  '45': 'Madhya Pradesh',
  '46': 'Madhya Pradesh',
  '47': 'Madhya Pradesh',
  '48': 'Madhya Pradesh',
  '49': 'Chhattisgarh',
  '50': 'Telangana',
  '51': 'Andhra Pradesh',
  '52': 'Andhra Pradesh',
  '53': 'Andhra Pradesh',
  '56': 'Karnataka',
  '57': 'Karnataka',
  '58': 'Karnataka',
  '59': 'Karnataka',
  '60': 'Tamil Nadu',
  '61': 'Tamil Nadu',
  '62': 'Tamil Nadu',
  '63': 'Tamil Nadu',
  '64': 'Tamil Nadu',
  '67': 'Kerala',
  '68': 'Kerala',
  '69': 'Kerala',
  '70': 'West Bengal',
  '71': 'West Bengal',
  '72': 'West Bengal',
  '73': 'West Bengal',
  '74': 'West Bengal',
  '75': 'Odisha',
  '76': 'Odisha',
  '77': 'Odisha',
  '78': 'Assam',
  '79': 'North Eastern Region',
  '80': 'Bihar',
  '81': 'Bihar',
  '82': 'Jharkhand',
  '83': 'Jharkhand',
  '84': 'Bihar',
  '85': 'Bihar'
};

const PIN_CENTERS: Record<string, { lat: number; lng: number }> = {
  '395': { lat: 21.1702, lng: 72.8311 },
  '394': { lat: 21.2179, lng: 72.8856 },
  '380': { lat: 23.0225, lng: 72.5714 },
  '390': { lat: 22.3072, lng: 73.1812 },
  '360': { lat: 22.3039, lng: 70.8022 },
  '400': { lat: 19.0760, lng: 72.8777 },
  '411': { lat: 18.5204, lng: 73.8567 },
  '110': { lat: 28.6139, lng: 77.2090 },
  '560': { lat: 12.9716, lng: 77.5946 },
  '600': { lat: 13.0827, lng: 80.2707 },
  '500': { lat: 17.3850, lng: 78.4867 },
  '700': { lat: 22.5726, lng: 88.3639 },
  '302': { lat: 26.9124, lng: 75.7873 },
};

/**
 * Instantly resolve a 6-digit Indian PIN code to City and State
 */
export function lookupIndianPincode(pincode: string): PincodeInfo | null {
  const cleanPin = pincode.replace(/\D/g, '');
  if (cleanPin.length !== 6) return null;

  const prefix3 = cleanPin.substring(0, 3);
  const center = PIN_CENTERS[prefix3];
  if (THREE_DIGIT_DISTRICTS[prefix3]) {
    return {
      city: THREE_DIGIT_DISTRICTS[prefix3].city,
      state: THREE_DIGIT_DISTRICTS[prefix3].state,
      ...(center ? { lat: center.lat, lng: center.lng } : {})
    };
  }

  const prefix2 = cleanPin.substring(0, 2);
  if (TWO_DIGIT_STATES[prefix2]) {
    return {
      city: '',
      state: TWO_DIGIT_STATES[prefix2]
    };
  }

  return null;
}
