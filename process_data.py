import pandas as pd
import json
import re

def process_survey_data(csv_file='only_complete.csv', output_file='data.js'):
    # Read the CSV. Row 0 = Headers, Row 1 = Group IDs (0, 0.1, 0.2, etc.)
    df = pd.read_csv(csv_file, header=None)
    
    headers = df.iloc[0].astype(str).tolist()
    group_ids = df.iloc[1].astype(str).tolist()
    
    # The actual survey responses start from row 2
    data = df.iloc[2:].copy()
    
    processed_data = []
    groups = {}
    
    # 1. Strictly filter and group columns (Only '0' and '0.x')
    for i, gid in enumerate(group_ids):
        gid = gid.strip()
        # Ensure it is exactly '0' or starts with '0.' 
        # This explicitly ignores '1', '2', empty strings, etc.
        if gid == '0' or gid.startswith('0.'):
            if gid not in groups:
                groups[gid] = []
            groups[gid].append(i)
            
    # 2. Process Data
    for gid, indices in groups.items():
        if gid == '0':
            # Process single, standalone questions
            for idx in indices:
                val_counts = data.iloc[:, idx].dropna().value_counts()
                if not val_counts.empty:
                    processed_data.append({
                        "id": f"q_single_{idx}",
                        "type": "single",
                        "title": headers[idx].strip(),
                        "labels": val_counts.index.tolist(),
                        "values": val_counts.values.tolist()
                    })
        else:
            # Process grouped questions (0.1, 0.2, etc.)
            group_headers = [headers[i].strip() for i in indices]
            subQuestions = []
            
            # Custom Title Logic
            if gid == '0.1':
                title = "I feel valued for my:"
                sub_titles = [re.sub(r'(?i)i feel valued for my|activities|:', '', h).strip() for h in group_headers]
            elif gid == '0.2':
                title = "Which of these are allocated or distributed equitably at SEDTI:"
                sub_titles = [re.split(r'(?i)\bare\b|\bis\b', h)[0].strip() for h in group_headers]
            else:
                title = f"Related Metrics (Group {gid})"
                sub_titles = group_headers
            
            for idx, sub_title in zip(indices, sub_titles):
                val_counts = data.iloc[:, idx].dropna().value_counts()
                if not val_counts.empty:
                    subQuestions.append({
                        "subTitle": sub_title if sub_title else "General",
                        "labels": val_counts.index.tolist(),
                        "values": val_counts.values.tolist()
                    })
                    
            if subQuestions:
                processed_data.append({
                    "id": f"q_group_{gid.replace('.', '_')}",
                    "type": "group",
                    "title": title,
                    "subQuestions": subQuestions
                })

    js_content = f"const dashboardData = {json.dumps(processed_data, indent=2)};"
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(js_content)
        
    print(f"✅ Processing complete! Filtered only 0 and 0.x columns. Data saved to {output_file}.")

if __name__ == "__main__":
    process_survey_data()