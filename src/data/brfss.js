/*
 * BRFSS study: literature review and study design only. Nothing here is a
 * result, and no count of papers or data rows is given until one is recorded.
 * `state` is shown beside every item: current (being worked on) or planned.
 */
export const brfss = {
  title: "Comparing health survey models fairly",
  summary:
    "A literature review and study design asking when prediction results from the Behavioral Risk Factor Surveillance System can be compared. No model has been trained yet.",
  about: "https://www.cdc.gov/brfss/",
  motivation: [
    "The Behavioral Risk Factor Surveillance System is a yearly telephone survey of adults in the United States, run by the Centers for Disease Control and Prevention. Because its data is public, many papers use it to predict health conditions.",
    "Their scores often sit side by side in related-work tables. But a score depends on which survey year was used, how the outcome was defined, which answers the model could see and how the test set was made. I want to know how much of the difference between papers is the model, and how much is everything around it.",
  ],
  track: [
    ["Survey year", "Questions change between years, and some are only asked in certain states.", "current"],
    ["Outcome definition", "Which survey answers count as having the condition, and what happens to “don’t know”.", "current"],
    ["Available predictors", "Whether an input would really be known before the outcome, or already reveals it.", "current"],
    ["Validation split", "How test rows were chosen, and whether any balancing happened before the split.", "current"],
    ["Survey weights", "Whether the sampling design is used, and what population the score then describes.", "planned"],
    ["Reported measures", "Whether recall, calibration and the base rate are given beside accuracy.", "planned"],
  ],
  criteria: [
    ["One clear outcome", "A condition recorded the same way in every year or dataset compared."],
    ["Shared predictors", "Enough questions in common to train on one source and test on another."],
    ["Public access", "Data others can download, so each step can be repeated."],
    ["Documented coding", "A codebook that explains missing, refused and skipped answers."],
  ],
  protocols: [
    { id: "random", label: "Random split", asks: "Can the model predict people from the same survey?", note: "The usual choice. Training and test rows share a year, so this says least about new data." },
    { id: "time", label: "Later year", asks: "Does it still work a year later?", note: "Train on earlier years and test on the next one. Changes in the questions become visible." },
    { id: "dataset", label: "Another dataset", asks: "Does the conclusion survive a different survey?", note: "Train on BRFSS and test on a second source with matching questions. The hardest test, and the one I most want to run." },
  ],
  steps: [
    ["Finish the review", "Record year, outcome, predictors and split for each study in one table.", "current"],
    ["Fix the protocol", "Write down the outcome, predictors, splits and measures before training anything.", "planned"],
    ["Logistic regression baseline", "A simple, readable model that anything more complex has to beat.", "planned"],
    ["Repeat across years", "Train on one set of years and test on another.", "planned"],
    ["Test on another dataset", "Check whether the order of the models stays the same.", "planned"],
  ],
};
