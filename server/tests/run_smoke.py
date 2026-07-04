import urllib.request
import urllib.error
import json
import os
import sys

PORT = int(os.environ.get("PANGU_TEST_PORT", "8005"))
BASE = f"http://127.0.0.1:{PORT}"


def req(method, path, data=None, timeout=10):
    url = BASE + path
    headers = {"Content-Type": "application/json"}
    body = None
    if data is not None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            code = resp.getcode()
            try:
                j = json.loads(raw)
            except Exception:
                j = raw
            return code, j
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8')
            j = json.loads(body)
        except Exception:
            j = body if body else str(e)
        return e.code, j
    except Exception as e:
        print("Request failed:", e)
        return None, str(e)


def fail(msg):
    print("[FAIL]", msg)
    sys.exit(1)


if __name__ == '__main__':
    print('Checking /api/inspiration-seeds')
    code, data = req('GET', '/api/inspiration-seeds')
    if code != 200:
        fail(f'inspiration-seeds returned {code}: {data}')
    print('OK: seeds count =', len(data.get('seeds', [])))

    print('Checking /api/material-library')
    code, data = req('GET', '/api/material-library')
    if code != 200:
        fail(f'material-library returned {code}: {data}')
    print('OK: library count =', len(data.get('library', [])))

    print('Creating project')
    payload = {"name": "自动化测试项目", "description": "由非pytest脚本创建"}
    code, data = req('POST', '/api/projects', payload)
    if code != 200:
        fail(f'create project failed: {code} {data}')
    project_id = data.get('id')
    print('Created project id=', project_id)

    print('Adding character')
    char = {"name": "测试角", "role_type": "主角"}
    code, data = req('POST', f'/api/projects/{project_id}/characters', char)
    if code != 200:
        fail(f'add character failed: {code} {data}')
    print('Added character id=', data.get('id'))

    print('Running workflow W0')
    wf = {"stage_id": 0, "project_id": str(project_id), "input_data": {}}
    code, data = req('POST', '/api/workflow', wf, timeout=30)
    if code != 200:
        fail(f'workflow failed: {code} {data}')
    print('Workflow result stage_id=', data.get('stage_id'))

    print('Deleting project')
    code, data = req('DELETE', f'/api/projects/{project_id}')
    if code != 200:
        fail(f'delete project failed: {code} {data}')
    print('Deleted project')

    print('\nSMOKE TESTS PASSED')
    sys.exit(0)
