/**
 * SMARTHOME SERVICES AUTOMATED API INTEGRATION TESTS
 * Verifies key authentication endpoints, device state controls,
 * and Role-Based Access Control limits (RBAC).
 */

const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('🧪 Starting SmartHome Services Integration Test Suite...\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, message: string) => {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  };

  try {
    // -------------------------------------------------------------
    // Test 1: Admin Login
    // -------------------------------------------------------------
    console.log('🔄 Running Test 1: Administrator Login...');
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@smarthome.io', password: 'password123' }),
    });
    
    assert(adminLoginRes.status === 200, 'Admin login status code is 200');
    const adminData = (await adminLoginRes.json()) as any;
    assert(!!adminData.token, 'Admin login response contains bearer token');
    assert(adminData.user.role === 'ADMIN', 'Logged in user has ADMIN role');
    const adminToken = adminData.token;

    // -------------------------------------------------------------
    // Test 2: Fetch Devices
    // -------------------------------------------------------------
    console.log('\n🔄 Running Test 2: Fetching Devices...');
    const devicesRes = await fetch(`${BASE_URL}/devices`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });
    assert(devicesRes.status === 200, 'Fetch devices response is 200');
    const devices = (await devicesRes.json()) as any[];
    assert(Array.isArray(devices), 'Devices response is an array');
    
    // Find light and lock devices
    const lightDevice = devices.find((d: any) => d.type === 'LIGHT');
    const lockDevice = devices.find((d: any) => d.type === 'LOCK');
    
    assert(!!lightDevice, 'System contains at least one LIGHT device');
    assert(!!lockDevice, 'System contains at least one LOCK device');

    // -------------------------------------------------------------
    // Test 3: Admin controlling Light Device
    // -------------------------------------------------------------
    console.log('\n🔄 Running Test 3: Admin Toggling Light brightness...');
    const lightControlRes = await fetch(`${BASE_URL}/devices/${lightDevice.id}/control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ power: true, brightness: 95 }),
    });
    assert(lightControlRes.status === 200, 'Light control returns status 200');
    const lightData = (await lightControlRes.json()) as any;
    const lightState = JSON.parse(lightData.stateJson);
    assert(lightState.power === true && lightState.brightness === 95, 'Light state is correctly updated to Power=true, Brightness=95%');

    // -------------------------------------------------------------
    // Test 4: Guest Login & RBAC Control Lock check
    // -------------------------------------------------------------
    console.log('\n🔄 Running Test 4: Guest Login & Security RBAC Check...');
    const guestLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guest@smarthome.io', password: 'password123' }),
    });
    assert(guestLoginRes.status === 200, 'Guest login status code is 200');
    const guestData = (await guestLoginRes.json()) as any;
    const guestToken = guestData.token;
    assert(guestData.user.role === 'GUEST', 'Logged in user has GUEST role');

    // Guest tries to control light (Should be allowed)
    console.log('🔄 Guest Toggling Light power...');
    const guestLightRes = await fetch(`${BASE_URL}/devices/${lightDevice.id}/control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ power: false }),
    });
    assert(guestLightRes.status === 200, 'Guest is ALLOWED to control standard lights (status 200)');

    // Guest tries to toggle security door lock (Should be BLOCKED!)
    console.log('🔄 Guest attempting to Unlock Security Lock (Should fail)...');
    const guestLockRes = await fetch(`${BASE_URL}/devices/${lockDevice.id}/control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ locked: false }),
    });
    assert(guestLockRes.status === 403, 'Guest is BLOCKED from operating locks (status 403)');
    const errorData = (await guestLockRes.json()) as any;
    assert(errorData.error.includes('Guests cannot operate security devices'), 'Error warning message contains correct policy detail');

    // -------------------------------------------------------------
    // Test 5: Fetch Energy Stats
    // -------------------------------------------------------------
    console.log('\n🔄 Running Test 5: Fetching Energy Stats analytics...');
    const energyRes = await fetch(`${BASE_URL}/analytics/energy`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });
    assert(energyRes.status === 200, 'Fetch energy stats response is 200');
    const energy = (await energyRes.json()) as any;
    assert(!!energy.chartData && !!energy.categoryData, 'Response contains charts data and category data array');

    // -------------------------------------------------------------
    // Final Summary
    // -------------------------------------------------------------
    console.log('\n=========================================');
    console.log(`📊 TEST SUITE SUMMARY:`);
    console.log(`   Passed: ${passed}`);
    console.log(`   Failed: ${failed}`);
    console.log('=========================================');
    
    if (failed > 0) {
      process.exit(1);
    } else {
      console.log('🎉 All systems verified successfully!');
      process.exit(0);
    }
  } catch (error) {
    console.error('❌ Error during testing:', error);
    process.exit(1);
  }
}

runTests();
