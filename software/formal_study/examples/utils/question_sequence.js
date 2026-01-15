
// const conditions = [
//     'spatial',
//     'pitch',
//     'tempo'
// ]

const conditions = [
    'pitch',
    'spatial'
]

const COMPARE_TASK_CORRECT_ANSWER = ['A', 'A', 'A', 'C', 'B', 'C', 'B', 'C', 'B', 'C', 'B', 'C']
const TREND_TASK_CORRECT_ANSWER = ['A', 'B', 'C', 'D', 'C', 'D', 'C', 'D', 'C', 'D', 'C', 'D']
const SINGLE_VALUE_CORRECT_ANSWER = [-2, 2, -10, 8, 6, 5, 4, -1, -4, 1, 7, -3, -6, -5, -9, 0, 3, -8, 10, 9, -7]

function overall_test (start_index=0, end_index=6, input_conditions=conditions) {
    // return _.flatMap(_.shuffle(conditions), condition => {
    return _.flatMap(input_conditions, condition => {
        let questions = []

        questions = questions.concat(['single'].flatMap(series_type => _.flatMap(_.range(0, 12).sort(() => (Math.random() - 0.5)), data_index => {
            return [
                {
                    condition,
                    series_type,
                    data_index,
                    "question_id": `${condition}-compare-${series_type}-${data_index}-q1`,
                    "type": "pose estimation.  ",
                    "test_content": `${series_type}_compare`,
                    "action_hint": "[wait for the audience to answer]",
                    "content": "A. 1 and 2 are equal B. 1 greater than 2 C. 2 greater than 1",
                    "action": "Record the answer",
                    "answer":-1,
                    "correct_answer": COMPARE_TASK_CORRECT_ANSWER[data_index]
                }
            ]
        })))

        questions = questions.concat(['single'].flatMap(series_type => _.flatMap(_.range(start_index, 12).sort(() => (Math.random() - 0.5)), data_index => {
                return [
                    {
                        condition,
                        series_type,
                        data_index,
                        "question_id": `${condition}-linear-${series_type}-${data_index}-q1`,
                        "type": "You will hear single series data. You are expected to differentiate the trend of the data after the full play of the data",
                        "test_content": `${series_type}_linear`,
                        "action_hint": "[wait for the audience to answer]",
                        "content": "What is the trend of each of the data /n A. All the way up B. All the way Down C.Up and Down D. Down and Up E. No Change",
                        "action": "Record the answer",
                        "answer":-1,
                        "correct_answer": TREND_TASK_CORRECT_ANSWER[data_index]
                    }
                ]
            })))

        questions = questions.concat(['single'].flatMap(series_type => _.flatMap(_.range(start_index, 21).sort(() => (Math.random() - 0.5)), data_index => {
            return [
                {
                    condition,
                    series_type,
                    data_index,
                    "question_id": `${condition}-random-${series_type}-${data_index}-q1`,
                    "test_content": `${series_type}_random`,
                    "type": "from -10 to 10, what is the value?",
                    "action_hint": "[Inform the audience that a random value is comming]",
                    "content": `You will hear the repeat of one value. Please tell me is this number positive or negative and what is the value?`,
                    "action": "play_audio",
                    "answer":-1,
                    "correct_answer": SINGLE_VALUE_CORRECT_ANSWER[data_index]
                }
            ]
        })))

        return questions
    })
}
