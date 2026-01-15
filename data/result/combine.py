import json

# 读取两个JSON文件
with open('blv_compare.json', 'r') as f:
    blv_data = json.load(f)

with open('sighted_compare.json', 'r') as f:
    sighted_data = json.load(f)

# 创建结果字典
combined_data = {}

# 遍历主要类别
for category in ['spatial-compare', 'pitch-compare']:
    combined_data[category] = {}
    
    # 遍历GAP类别
    for gap in ['GAP_0', 'GAP_3', 'GAP_6', 'GAP_9']:
        # 合并correct_num和total_num
        combined_correct = (blv_data[category][gap]['correct_num'] + 
                          sighted_data[category][gap]['correct_num'])
        combined_total = (blv_data[category][gap]['total_num'] + 
                         sighted_data[category][gap]['total_num'])
        
        # 存储合并结果
        combined_data[category][gap] = {
            'correct_num': combined_correct,
            'total_num': combined_total
        }

# 将合并结果写入新的JSON文件
with open('combine.json', 'w') as f:
    json.dump(combined_data, f, indent=4)