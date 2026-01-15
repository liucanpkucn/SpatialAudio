
const conditions = ['spatial'];

const SINGLE_VALUE_CORRECT_ANSWER = [3, 9, 2, 0, 7, -6, -7, -5, -2, -8]

function overall_test (start_index=0, end_index=6, input_conditions=conditions) {
    // return _.flatMap(_.shuffle(conditions), condition => {
    return _.flatMap(input_conditions, condition => {
        let questions = []

        questions = questions.concat(['single'].flatMap(series_type => _.flatMap(_.range(start_index, 10).sort(() => (Math.random() - 0.5)), data_index => {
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
