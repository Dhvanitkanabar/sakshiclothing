import fs from 'fs';
import path from 'path';

describe('Security Remediation: SEC-V2-04 Android Hardening Verification', () => {
  const manifests = [
    'android/app-customer/src/main/AndroidManifest.xml',
    'android/app-admin/src/main/AndroidManifest.xml',
    'frontend/customer/android/app/src/main/AndroidManifest.xml'
  ];

  const networkConfigs = [
    'android/app-customer/src/main/res/xml/network_security_config.xml',
    'android/app-admin/src/main/res/xml/network_security_config.xml',
    'frontend/customer/android/app/src/main/res/xml/network_security_config.xml'
  ];

  const dataExtractionRules = [
    'android/app-customer/src/main/res/xml/data_extraction_rules.xml',
    'android/app-admin/src/main/res/xml/data_extraction_rules.xml',
    'frontend/customer/android/app/src/main/res/xml/data_extraction_rules.xml'
  ];

  const mainActivities = [
    'android/app-customer/src/main/java/store/sakshiclothing/customer/MainActivity.java',
    'android/app-admin/src/main/java/store/sakshiclothing/admin/MainActivity.java',
    'frontend/customer/android/app/src/main/java/store/sakshiclothing/customer/MainActivity.java'
  ];

  test('1. Every Android Manifest explicitly sets allowBackup="false"', () => {
    manifests.forEach((mPath) => {
      const content = fs.readFileSync(path.resolve(mPath), 'utf8');
      expect(content).toContain('android:allowBackup="false"');
      expect(content).not.toContain('android:allowBackup="true"');
    });
  });

  test('2. Every Android Manifest explicitly sets usesCleartextTraffic="false"', () => {
    manifests.forEach((mPath) => {
      const content = fs.readFileSync(path.resolve(mPath), 'utf8');
      expect(content).toContain('android:usesCleartextTraffic="false"');
      expect(content).not.toContain('android:usesCleartextTraffic="true"');
    });
  });

  test('3. Every Android project has data_extraction_rules.xml excluding cloud backup and device transfer', () => {
    dataExtractionRules.forEach((dPath) => {
      expect(fs.existsSync(path.resolve(dPath))).toBe(true);
      const content = fs.readFileSync(path.resolve(dPath), 'utf8');
      expect(content).toContain('<cloud-backup>');
      expect(content).toMatch(/<exclude.*path="\."\s*\/>/);
    });
  });

  test('4. Network Security Configs enforce cleartextTrafficPermitted="false" and restrict base-config to system certificates', () => {
    networkConfigs.forEach((nPath) => {
      expect(fs.existsSync(path.resolve(nPath))).toBe(true);
      const content = fs.readFileSync(path.resolve(nPath), 'utf8');
      expect(content).toContain('cleartextTrafficPermitted="false"');
      // Must not allow user certs in base-config
      const baseConfigMatch = content.match(/<base-config[^>]*>([\s\S]*?)<\/base-config>/);
      expect(baseConfigMatch).toBeTruthy();
      expect(baseConfigMatch[1]).not.toContain('src="user"');
    });
  });

  test('5. Admin app enforces FLAG_SECURE against screenshots and screen recording', () => {
    const adminActivity = fs.readFileSync(path.resolve('android/app-admin/src/main/java/store/sakshiclothing/admin/MainActivity.java'), 'utf8');
    expect(adminActivity).toContain('FLAG_SECURE');
  });

  test('6. Every MainActivity disables file access and mixed content in WebSettings', () => {
    mainActivities.forEach((actPath) => {
      const content = fs.readFileSync(path.resolve(actPath), 'utf8');
      expect(content).toContain('setAllowFileAccess(false)');
      expect(content).toContain('MIXED_CONTENT_NEVER_ALLOW');
      expect(content).not.toContain('MIXED_CONTENT_ALWAYS_ALLOW');
    });
  });
});
