# Event Ticket Booking System – Test Report

## 1. Testing Overview

The backend application was tested using Vitest and Supertest.

Testing focused on authentication, request validation, authorization, event management, booking operations, and application health checks.

## 2. Test Execution

**Command:**

```bash
npm test
```

**Test Environment:**
- Test Framework: Vitest 4.1.12
- HTTP Testing Library: Supertest
- Database: Local MongoDB test database
- Execution Mode: Sequential file execution

## 3. Test Results

| Metric | Result |
|---|---:|
| Total Test Files | 12 |
| Test Files Passed | 12 |
| Total Tests | 96 |
| Tests Passed | 96 |
| Tests Failed | 0 |

**Overall Result: PASS**

## 4. Test Coverage Areas

- User authentication and login.
- Incorrect password handling.
- Request validation.
- Authentication middleware.
- Admin authorization middleware.
- Event controller and event model.
- Booking controller and booking model.
- Booking history.
- Application health-check endpoint.
- Booking failure handling and seat restoration.

## 5. Execution Summary

The latest recorded backend test execution completed successfully.

All 12 test files passed, with 96 tests passing and zero test failures.

The booking failure handling test also verified the seat restoration scenario when booking creation fails.

## 6. Conclusion

The backend automated test suite completed successfully. The results demonstrate that the tested authentication, authorization, event, and booking functionality passed the executed automated tests.

**Final Result: 96 Passed | 0 Failed**