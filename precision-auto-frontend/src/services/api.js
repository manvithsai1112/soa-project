import axios from 'axios';

// The frontend communicates strictly through the API Gateway at port 8080.
// When running with Vite dev server proxy, relative URLs are proxied to http://localhost:8080.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});


// ================= JWT REQUEST INTERCEPTOR =================

api.interceptors.request.use(
  (config) => {

    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);


// ================= JWT RESPONSE INTERCEPTOR =================

api.interceptors.response.use(

  (response) => response,

  (error) => {

    if (
      error.response &&
      error.response.status === 401
    ) {

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (
        !window.location.pathname.includes('/login') &&
        window.location.pathname !== '/'
      ) {

        window.location.href = '/login?expired=true';

      }
    }

    return Promise.reject(error);
  }
);


// ================= AUTH SERVICE =================

export const authApi = {

  login: async (credentials) => {

    const response = await api.post(
      '/auth-service/auth/login',
      credentials
    );

    return response.data;
  },


  register: async (userData) => {

    const response = await api.post(
      '/auth-service/auth/register',
      userData
    );

    return response.data;
  },

};


// ================= BOOKING SERVICE =================

export const bookingApi = {

  getAll: async () => {

    const response = await api.get(
      '/booking-service/bookings'
    );

    return response.data;
  },


  getById: async (id) => {

    const response = await api.get(
      `/booking-service/bookings/${id}`
    );

    return response.data;
  },


  create: async (appointment) => {

    const response = await api.post(
      '/booking-service/bookings',
      appointment
    );

    return response.data;
  },


  cancel: async (id) => {

    const response = await api.delete(
      `/booking-service/bookings/${id}`
    );

    return response.data;
  },


  // Complete a service booking.
  // This triggers:
  // Booking → Service Record → Billing

  complete: async (id, serviceRecord) => {

    const response = await api.post(
      `/booking-service/bookings/${id}/complete`,
      serviceRecord
    );

    return response.data;
  },

};


// ================= SERVICE RECORD =================

export const recordApi = {

  getAll: async (vehicleNumber) => {

    const response = await api.get(
      '/service-record/records',
      vehicleNumber ? { params: { vehicleNumber } } : undefined
    );

    return response.data;
  },


  getById: async (id) => {

    const response = await api.get(
      `/service-record/records/${id}`
    );

    return response.data;
  },


  create: async (record) => {

    const response = await api.post(
      '/service-record/records',
      record
    );

    return response.data;
  },


  delete: async (id) => {

    const response = await api.delete(
      `/service-record/records/${id}`
    );

    return response.data;
  },

};


// ================= BILLING SERVICE =================

export const billingApi = {

  getAll: async () => {

    const response = await api.get(
      '/billing-service/billing'
    );

    return response.data;
  },


  getById: async (id) => {

    const response = await api.get(
      `/billing-service/billing/${id}`
    );

    return response.data;
  },


  create: async (billing) => {

    const response = await api.post(
      '/billing-service/billing',
      billing
    );

    return response.data;
  },


  delete: async (id) => {

    const response = await api.delete(
      `/billing-service/billing/${id}`
    );

    return response.data;
  },

};


// ================= ADMIN USER MANAGEMENT =================

export const adminApi = {
  getUsers: async () => {
    const response = await api.get('/auth-service/admin/users');
    return response.data;
  },
  updateRole: async (username, role) => {
    const response = await api.put(
      `/auth-service/admin/users/${encodeURIComponent(username)}/role`,
      { role }
    );
    return response.data;
  },
};

export default api;