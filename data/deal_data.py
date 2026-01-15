import json
import os
from collections import defaultdict

def process_formative_study(directory_path, participants=None, exclude_participants=False):
    results = defaultdict(lambda: defaultdict(list))
    
    for user_folder in os.listdir(directory_path):
        # Skip if participant filtering is enabled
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
                
                method_task_scores = defaultdict(lambda: defaultdict(list))
                
                for item in data:
                    question_id = item['question_id']
                    parts = question_id.split('-')
                    if len(parts) >= 3:
                        method = parts[0]  # spatial or pitch
                        task = parts[1]    # random, compare, etc.
                        
                        if task == 'compare' or task == 'linear':
                            is_correct = item['answer'] == item['correct_answer']
                            method_task_scores[method][task].append(1 if is_correct else 0)
                        elif task == 'random':
                            try:
                                user_answer = int(item['answer'])
                                correct_answer = int(item['correct_answer'])
                                
                                user_sign = 1 if user_answer > 0 else (-1 if user_answer < 0 else 0)
                                correct_sign = 1 if correct_answer > 0 else (-1 if correct_answer < 0 else 0)
                                sign_correct = user_sign == correct_sign
                                method_task_scores[method]['sign'].append(1 if sign_correct else 0)
                                
                                exact_match = user_answer == correct_answer
                                method_task_scores[method]['exact_match'].append(1 if exact_match else 0)
                                
                                diff = abs(user_answer - correct_answer)
                                method_task_scores[method]['diff'].append(diff)
                            except ValueError:
                                continue
                
                for method, tasks in method_task_scores.items():
                    for task, scores in tasks.items():
                        if task != 'diff':
                            accuracy = sum(scores) / len(scores) if scores else 0
                            results[task][f"method{1 if method == 'spatial' else 2}"].append(accuracy)
                        else:
                            avg_diff = sum(scores) / len(scores) if scores else 0
                            results[task][f"method{1 if method == 'spatial' else 2}"].append(avg_diff)
    
    output = {
        "config": {
            "methodNames": {
                "method1": "SpaudioData",
                "method2": "Pitch"
            },
            "groupNames": {
                "Group A": "Comparison",
                "Group B": "Trend", 
                "Group C": "Sign",
                "Group D": "Exact Match",
                "Group E": "Value Difference"
            }
        },
        "data": {
            "Group A": {
                "Method 1": results["compare"]["method1"],
                "Method 2": results["compare"]["method2"]
            },
            "Group B": {
                "Method 1": results["linear"]["method1"],
                "Method 2": results["linear"]["method2"]
            },
            "Group C": {
                "Method 1": results["sign"]["method1"],
                "Method 2": results["sign"]["method2"]
            },
            "Group D": {
                "Method 1": results["exact_match"]["method1"],
                "Method 2": results["exact_match"]["method2"]
            },
            "Group E": {
                "Method 1": results["diff"]["method1"],
                "Method 2": results["diff"]["method2"]
            }
        }
    }
    
    return output

# 使用示例
directory_path = "formal_study"
blind_participants = ['P17', 'P18', 'P19', 'P20', 'P21', 'P22', 'P23', 'P24', 'P25', 'P26']

# 处理所有参与者数据
all_results = process_formative_study(directory_path)
with open('all_results.json', 'w', encoding="utf-8") as f:
    json.dump(all_results, f, indent=4)

# 只处理盲人参与者数据
blind_results = process_formative_study(directory_path, blind_participants)
with open('blind_results.json',  'w', encoding="utf-8") as f:
    json.dump(blind_results, f, indent=4)

# 只处理明眼参与者数据
sighted_results = process_formative_study(directory_path, blind_participants, exclude_participants=True)
with open('sighted_results.json', 'w', encoding="utf-8") as f:
    json.dump(sighted_results, f, indent=4)
