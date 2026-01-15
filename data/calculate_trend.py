import json
import os
from collections import defaultdict

def get_gap_from_data_index(data_index):
    if 0 <= data_index <= 3:
        return 3
    elif 4 <= data_index <= 7:
        return 6
    elif 8 <= data_index <= 11:
        return 9
    return None

def process_formative_study(directory_path, participants=None, exclude_participants=False):
    # 初始化结果字典
    gap_results = {
        "spatial-linear": {
            "GAP_3": {"correct_num": 0, "total_num": 0},
            "GAP_6": {"correct_num": 0, "total_num": 0},
            "GAP_9": {"correct_num": 0, "total_num": 0}
        },
        "pitch-linear": {
            "GAP_3": {"correct_num": 0, "total_num": 0},
            "GAP_6": {"correct_num": 0, "total_num": 0},
            "GAP_9": {"correct_num": 0, "total_num": 0}
        }
    }
    
    for user_folder in os.listdir(directory_path):
        # 处理参与者过滤
        if participants is not None:
            if exclude_participants and user_folder in participants:
                continue
            elif not exclude_participants and user_folder not in participants:
                continue
                
        user_path = os.path.join(directory_path, user_folder)
        if os.path.isdir(user_path):
            json_files = [f for f in os.listdir(user_path) if f.endswith('.json')]
            if json_files:
                json_path = os.path.join(user_path, json_files[0])
                
                with open(json_path, 'r') as f:
                    data = json.load(f)
                
                for item in data:
                    question_id = item['question_id']
                    parts = question_id.split('-')
                    
                    # 只处理linear任务
                    if len(parts) >= 3 and parts[1] == 'linear':
                        method = parts[0]  # spatial or pitch
                        data_index = int(item.get('data_index', -1))
                        
                        gap = get_gap_from_data_index(data_index)
                        if gap is not None:
                            result_key = f"{method}-linear"
                            gap_key = f"GAP_{gap}"
                            
                            # 增加总数
                            gap_results[result_key][gap_key]["total_num"] += 1
                            
                            # 如果答案正确，增加正确数
                            if item['answer'] == item['correct_answer']:
                                gap_results[result_key][gap_key]["correct_num"] += 1
    
    return gap_results

# 使用示例
directory_path = "formal_study"
blind_participants = ['P17', 'P18', 'P19', 'P20', 'P21', 'P22', 'P23', 'P24', 'P25', 'P26']

# 处理所有参与者数据
all_results = process_formative_study(directory_path)
with open('gap_all_results.json', 'w') as f:
    json.dump(all_results, f, indent=4)

# 只处理盲人参与者数据
blind_results = process_formative_study(directory_path, blind_participants)
with open('gap_blind_results.json', 'w') as f:
    json.dump(blind_results, f, indent=4)

# 只处理明眼参与者数据
sighted_results = process_formative_study(directory_path, blind_participants, exclude_participants=True)
with open('gap_sighted_results.json', 'w') as f:
    json.dump(sighted_results, f, indent=4)
