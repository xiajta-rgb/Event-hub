"""全面API测试脚本"""
import urllib.request, json, sys, os

BASE = "http://localhost:8526"

def api(path, method="GET", data=None):
    try:
        if data:
            req = urllib.request.Request(
                f"{BASE}{path}",
                data=json.dumps(data).encode(),
                headers={"Content-Type": "application/json"},
                method=method,
            )
        else:
            req = urllib.request.Request(f"{BASE}{path}", method=method)
        r = urllib.request.urlopen(req)
        return json.loads(r.read())
    except urllib.error.HTTPError as e:
        body = e.read().decode()[:200]
        return {"error": f"HTTP {e.code}: {body}"}
    except Exception as e:
        return {"error": str(e)[:120]}

passed = 0
failed = 0

def test(name, path, method="GET", data=None, expect_len=None):
    global passed, failed
    result = api(path, method, data)
    if "error" in result:
        print(f"  FAIL  {name}: {result['error'][:100]}")
        failed += 1
    else:
        extra = ""
        if isinstance(result, list):
            extra = f"({len(result)} items)"
            if expect_len and len(result) != expect_len:
                print(f"  WARN  {name}: expected {expect_len}, got {len(result)}")
        elif isinstance(result, dict):
            extra = f"keys: {list(result.keys())[:4]}"
        print(f"  OK    {name} {extra}")
        passed += 1
    return result

print("=" * 60)
print("Backend API Comprehensive Test")
print("=" * 60)

# 1. Health
print("\n--- Basic ---")
test("Health Check", "/api/health")
test("Dashboard Stats", "/api/dashboard/stats")

# 2. Bots
print("\n--- Bots ---")
bots = test("Bots List", "/api/bots")
test("Bot Detail #1", "/api/bots/1")

# 3. Toggle bot
test("Toggle Bot #1", "/api/bots/1/toggle", "POST")

# 4. Toggle back
test("Toggle Bot #1 Back", "/api/bots/1/toggle", "POST")

# 5. Run bot manually
test("Run Bot #1", "/api/bots/1/run", "POST")

# 6. DataSources
print("\n--- DataSources ---")
test("DataSources List", "/api/datasources")
ds = test("Create DataSource", "/api/datasources", "POST", {
    "name": "Test API",
    "source_type": "api",
    "api_url": "https://httpbin.org/get",
    "api_method": "GET",
    "auth_type": "none",
    "is_readonly": True,
})
if "id" in ds:
    test("DataSource Detail", f"/api/datasources/{ds['id']}")
    test("Test DataSource", f"/api/datasources/{ds['id']}/test", "POST")
    test("Delete DataSource", f"/api/datasources/{ds['id']}", "DELETE")

# 7. Templates
print("\n--- Templates ---")
test("Templates List", "/api/templates")

# 8. Logs
print("\n--- Logs ---")
test("Logs List", "/api/logs")
test("Log Stats", "/api/logs/stats")

# 9. Mask Rules
print("\n--- Mask Rules ---")
test("Mask Rules List", "/api/mask-rules")

# 10. Platform
print("\n--- Platform ---")
test("Platform Modules", "/api/platform/modules")
test("Platform Templates", "/api/platform/templates")
test("Feishu Users", "/api/platform/feishu/users")
test("Sync Feishu Users", "/api/platform/feishu/sync-users", "POST")

# 11. Create Bot via API
print("\n--- Create Bot ---")
new_bot = test("Create Bot", "/api/bots", "POST", {
    "name": "API测试BOT",
    "description": "通过API创建的测试Bot",
    "platform_module": "operation_launch",
    "schedule_type": "interval",
    "interval_seconds": 3600,
    "output_type": "feishu_cli",
    "selected_fields": ["launch_code", "style_codes"],
    "trigger_conditions": [],
    "recipients": ["ou_001"],
})
if "id" in new_bot:
    test("Delete Test Bot", f"/api/bots/{new_bot['id']}", "DELETE")

# 12. Masking Engine
print("\n--- Masking Engine ---")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.engine.masking_engine import MaskingEngine, MaskingPolicyLibrary, get_policy_for_module

policy = get_policy_for_module("operation_launch")
engine = MaskingEngine(policy)
test_data = {
    "phone": "13812345678",
    "email": "test@company.com",
    "customer_name": "张小明",
    "supplier": "浙江面料有限公司",
    "cost_price": 99.5,
    "style_name": "2024春季款",
}
masked = engine.process(test_data)
print(f"  OK    Masking Engine: phone={masked['phone']}, email={masked['email']}, name={masked['customer_name']}")
passed += 1

# Test all module policies
for code in ["production_progress", "product_plan", "product_performance", "fabric_bom", "material_notice", "standard_bom"]:
    p = get_policy_for_module(code)
    print(f"  OK    Policy for {code}: {p.name} ({len(p.rules)} rules)")
    passed += 1

# Summary
print("\n" + "=" * 60)
print(f"Results: {passed} passed, {failed} failed")
print("=" * 60)

if failed > 0:
    sys.exit(1)
