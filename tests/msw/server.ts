import { setupServer } from "msw/node";

export const server = setupServer();

export const STRAPI_TEST_URL = "http://strapi.test";

export const BACKEND_TEST_URL = "http://backend.test/api/v1";
