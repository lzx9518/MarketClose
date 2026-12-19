import runpy,json
route=runpy.run_path('dify/route.py')['main']
parse=runpy.run_path('dify/parse.py')['main']
for i in range(5):
    assert route(json.dumps({'item':{'scene':i}}))['route']
for a in [{'action':'lookup'},{'action':'draft','title':'快讯','body':'测试'},{'action':'clarify','reason':'缺资料'}]:
    assert json.loads(parse(json.dumps(a))['result']) == a
print('5 routes, 3 output formats passed')
