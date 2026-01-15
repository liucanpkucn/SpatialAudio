import json
import os
from collections import defaultdict

def analyze_by_correct_answer(directory_path, participants=None, exclude_participants=False):
    # 初始化数据结构来存储每个correct_answer的结果
    results = {
        'spatial': defaultdict(lambda: {'correct': 0, 'total': 0}),
        'pitch': defaultdict(lambda: {'correct': 0, 'total': 0})
    }
    
    # 遍历所有用户文件夹
    for user_folder in os.listdir(directory_path):
        # 参与者过滤
        if participants is not None:
            if exclude_participants:
                if user_folder in participants:
                    continue
            else:
                if user_folder not in participants:
                    continue
                    
        user_path = os.path.join(directory_path, user_folder)
        if os.path.isdir(user_path):
            json_files = [f for f in os.listdir(user_path) if f.endswith('.json')]
            if json_files:
                json_path = os.path.join(user_path, json_files[0])
                
                with open(json_path, 'r') as f:
                    data = json.load(f)
                
                # 处理每个问题
                for item in data:
                    question_id = item['question_id']
                    parts = question_id.split('-')
                    
                    if len(parts) >= 3 and parts[1] == 'random':
                        method = parts[0]  # spatial or pitch
                        try:
                            user_answer = int(item['answer'])
                            correct_answer = int(item['correct_answer'])
                            
                            # 计算是否完全正确
                            is_exact_match = user_answer == correct_answer
                            
                            # 更新统计数据
                            results[method][correct_answer]['total'] += 1
                            if is_exact_match:
                                results[method][correct_answer]['correct'] += 1
                                
                        except ValueError:
                            continue

    # 计算每个数字的正确率并格式化输出
    formatted_results = {
        "config": {
            "methodNames": {
                "method1": "Spatial",
                "method2": "Pitch"
            }
        },
        "data": defaultdict(dict)
    }

    # 对于每个数字（-10到10）
    for number in range(-10, 11):
        # Spatial方法的正确率
        spatial_accuracy = (results['spatial'][number]['correct'] / 
                          results['spatial'][number]['total'] 
                          if results['spatial'][number]['total'] > 0 else 0)
        
        # Pitch方法的正确率
        pitch_accuracy = (results['pitch'][number]['correct'] / 
                         results['pitch'][number]['total'] 
                         if results['pitch'][number]['total'] > 0 else 0)
        
        formatted_results["data"][str(number)] = {
            "Method 1": spatial_accuracy,
            "Method 2": pitch_accuracy,
            "trials_spatial": results['spatial'][number]['total'],
            "trials_pitch": results['pitch'][number]['total']
        }

    return formatted_results

# 使用示例
directory_path = "formal_study"
blind_participants = ['P17', 'P18', 'P19', 'P20', 'P21', 'P22', 'P23', 'P24', 'P25', 'P26']

# 1. 统计所有参与者
results_all = analyze_by_correct_answer(directory_path)
with open('accuracy_by_number.json', 'w') as f:
    json.dump(results_all, f, indent=4)

# 2. 统计 BLV 参与者
results_blv = analyze_by_correct_answer(directory_path, participants=blind_participants)
with open('accuracy_by_number_blv.json', 'w') as f:
    json.dump(results_blv, f, indent=4)

# 3. 统计 Sighted 参与者
results_sighted = analyze_by_correct_answer(directory_path, participants=blind_participants, exclude_participants=True)
with open('accuracy_by_number_sighted.json', 'w') as f:
    json.dump(results_sighted, f, indent=4)

# 打印一些基本统计信息 (这里只打印 All 的，以免刷屏)
print("\nAccuracy by number (All Participants):")
results = results_all
for number in range(-10, 11):
    number_str = str(number)
    if number_str in results["data"]:
        data = results["data"][number_str]
        print(f"\nNumber {number}:")
        print(f"Spatial: {data['Method 1']:.2%} ({data['trials_spatial']} trials)")
        print(f"Pitch: {data['Method 2']:.2%} ({data['trials_pitch']} trials)")

def update_html_with_data(json_data):
    html_path = 'distribution.html'
    if not os.path.exists(html_path):
        print(f"\nWarning: {html_path} not found. Skipping HTML update.")
        return

    with open(html_path, 'r', encoding='utf-8') as f:
        html_content = f.read()

    # 准备要注入的数据字符串
    # 我们只需要 data 部分，但为了方便，直接用 json.dumps 格式化
    data_str = json.dumps(json_data['data'], indent=4)
    
    # 构建替换的新内容
    new_assignment = f"const rawData = {data_str};"

    # 使用简单的字符串查找和替换，或者正则
    # 这里假设格式相对固定： const rawData = { ... };
    import re
    # 匹配 const rawData = { ... }; 
    # 注意：DOTALL 模式让 . 匹配换行符
    pattern = r"const rawData\s*=\s*\{.*?\};"
    
    # 检查是否匹配到
    if re.search(pattern, html_content, re.DOTALL):
        new_html_content = re.sub(pattern, new_assignment, html_content, flags=re.DOTALL)
        
        with open(html_path, 'w', encoding='utf-8') as f:
            f.write(new_html_content)
        print(f"\nSuccessfully updated {html_path} with new data.")
    else:
        print(f"\nError: Could not find 'const rawData = {{...}};' in {html_path}")

def update_compare_html(blv_data, sighted_data):
    html_path = 'distribution_compare.html'
    if not os.path.exists(html_path):
        print(f"\nWarning: {html_path} not found. Skipping compare HTML update.")
        return

    with open(html_path, 'r', encoding='utf-8') as f:
        html_content = f.read()

    # 注入 BLV 数据
    blv_str = json.dumps(blv_data['data'], indent=4)
    blv_pattern = r"const blvData\s*=\s*\{.*?\};"
    blv_assignment = f"const blvData = {blv_str};"
    
    # 注入 Sighted 数据
    sighted_str = json.dumps(sighted_data['data'], indent=4)
    sighted_pattern = r"const sightedData\s*=\s*\{.*?\};"
    sighted_assignment = f"const sightedData = {sighted_str};"

    import re
    new_html_content = html_content
    
    if re.search(blv_pattern, new_html_content, re.DOTALL):
        new_html_content = re.sub(blv_pattern, blv_assignment, new_html_content, flags=re.DOTALL)
    
    if re.search(sighted_pattern, new_html_content, re.DOTALL):
        new_html_content = re.sub(sighted_pattern, sighted_assignment, new_html_content, flags=re.DOTALL)
        
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(new_html_content)
    print(f"\nSuccessfully updated {html_path} with comparison data.")

# 更新 HTML 文件 (只注入所有数据，如果需要 BLV 数据注入，需要修改 HTML 结构)
update_html_with_data(results_all)

# 更新对比 HTML 文件
update_compare_html(results_blv, results_sighted)
