import json
import os
from collections import defaultdict

def get_gap_from_index(idx):
    """
    推断的 GAP 映射规则：
    0-2 -> GAP_0
    3-5 -> GAP_3
    6-8 -> GAP_6
    9-11 -> GAP_9
    """
    if 0 <= idx <= 2:
        return "GAP_0"
    elif 3 <= idx <= 5:
        return "GAP_3"
    elif 6 <= idx <= 8:
        return "GAP_6"
    elif 9 <= idx <= 11:
        return "GAP_9"
    return None

def process_compare_data(directory_path, target_participants=None, exclude_target=False):
    """
    统计 compare 任务的数据
    target_participants: 目标参与者列表
    exclude_target: 如果为 True，则排除列表中的人（即选择其他人）；如果为 False，则只选列表中的人。
    """
    
    # 初始化结果结构
    results = {
        "spatial-compare": {
            "GAP_0": {"correct_num": 0, "total_num": 0},
            "GAP_3": {"correct_num": 0, "total_num": 0},
            "GAP_6": {"correct_num": 0, "total_num": 0},
            "GAP_9": {"correct_num": 0, "total_num": 0}
        },
        "pitch-compare": {
            "GAP_0": {"correct_num": 0, "total_num": 0},
            "GAP_3": {"correct_num": 0, "total_num": 0},
            "GAP_6": {"correct_num": 0, "total_num": 0},
            "GAP_9": {"correct_num": 0, "total_num": 0}
        }
    }
    
    # 遍历目录
    if not os.path.exists(directory_path):
        print(f"Error: Directory {directory_path} not found.")
        return results

    for user_folder in os.listdir(directory_path):
        # 过滤隐藏文件
        if user_folder.startswith('.'):
            continue
            
        # 参与者筛选逻辑
        is_target = user_folder in target_participants if target_participants else False
        
        if exclude_target:
            # 我们想要非目标人群（例如 Sighted），如果当前用户是目标人群（BLV），则跳过
            if is_target:
                continue
        else:
            # 我们想要目标人群（例如 BLV），如果当前用户不是，则跳过
            if target_participants is not None and not is_target:
                continue

        user_path = os.path.join(directory_path, user_folder)
        if os.path.isdir(user_path):
            # 找到 JSON 文件
            json_files = [f for f in os.listdir(user_path) if f.endswith('.json')]
            if not json_files:
                continue
                
            json_path = os.path.join(user_path, json_files[0])
            
            try:
                with open(json_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                for item in data:
                    question_id = item.get('question_id', '')
                    parts = question_id.split('-')
                    
                    # 检查是否是 compare 任务
                    # question_id 格式通常是 method-task-type-index-q1
                    # 例如 pitch-compare-single-0-q1
                    if len(parts) >= 2 and parts[1] == 'compare':
                        method = parts[0] # spatial or pitch
                        data_index = item.get('data_index')
                        
                        if data_index is not None:
                            data_index = int(data_index)
                            gap_key = get_gap_from_index(data_index)
                            
                            if gap_key:
                                method_key = f"{method}-compare"
                                
                                if method_key in results:
                                    results[method_key][gap_key]["total_num"] += 1
                                    if item['answer'] == item['correct_answer']:
                                        results[method_key][gap_key]["correct_num"] += 1
                                        
            except Exception as e:
                print(f"Error processing {json_path}: {e}")

    return results

def main():
    directory_path = "formal_study"
    
    # 定义盲人参与者列表 (来自 deal_data.py)
    blind_participants = ['P17', 'P18', 'P19', 'P20', 'P21', 'P22', 'P23', 'P24', 'P25', 'P26']
    
    print("Processing BLV data...")
    blv_results = process_compare_data(directory_path, target_participants=blind_participants, exclude_target=False)
    
    print("Processing Sighted data...")
    sighted_results = process_compare_data(directory_path, target_participants=blind_participants, exclude_target=True)
    
    # 写入文件
    output_dir = "result"
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        
    blv_file = os.path.join(output_dir, "new_blv_compare.json")
    sighted_file = os.path.join(output_dir, "new_sighted_compare.json")
    
    with open(blv_file, 'w', encoding='utf-8') as f:
        json.dump(blv_results, f, indent=4)
    print(f"Generated {blv_file}")
    
    with open(sighted_file, 'w', encoding='utf-8') as f:
        json.dump(sighted_results, f, indent=4)
    print(f"Generated {sighted_file}")

    # 生成合并文件 (Combine)
    combine_results = {}
    for method in ["spatial-compare", "pitch-compare"]:
        combine_results[method] = {}
        for gap in ["GAP_0", "GAP_3", "GAP_6", "GAP_9"]:
            blv_data = blv_results[method][gap]
            sighted_data = sighted_results[method][gap]
            
            combine_results[method][gap] = {
                "correct_num": blv_data["correct_num"] + sighted_data["correct_num"],
                "total_num": blv_data["total_num"] + sighted_data["total_num"]
            }
            
    combine_file = os.path.join(output_dir, "new_combine_compare.json")
    with open(combine_file, 'w', encoding='utf-8') as f:
        json.dump(combine_results, f, indent=4)
    print(f"Generated {combine_file}")

    # 更新 HTML
    update_html(combine_results, blv_results, sighted_results)

def update_html(combine_data, blv_data, sighted_data):
    html_path = 'draw_compare_gap.html'
    if not os.path.exists(html_path):
        print(f"Warning: {html_path} not found. Skipping HTML update.")
        return

    # 准备数据
    data_to_inject = {
        "combine": combine_data,
        "blv": blv_data,
        "sighted": sighted_data
    }
    
    # 读取 HTML
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 替换数据
    # 寻找 const rawData = {};
    import re
    data_json = json.dumps(data_to_inject, indent=4)
    new_content = re.sub(
        r"const rawData = \{.*?\};", 
        f"const rawData = {data_json};", 
        content, 
        flags=re.DOTALL
    )
    
    # 写入 HTML
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print(f"Updated {html_path} with new data.")

if __name__ == "__main__":
    main()
