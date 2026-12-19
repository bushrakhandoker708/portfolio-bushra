import art from "../assets/credentials/inria-scikit-learn.webp";
import artSm from "../assets/credentials/inria-scikit-learn.sm.webp";
import still from "../assets/credentials/inria-scikit-learn.still.webp";

/*
 * Verifiable credentials, newest first. To add one: run scripts/credential-art.py on
 * its PDF, scripts/credential-still.mjs for the still, and add an entry here. The
 * academic overview, the CV page and the journey all read from this list. Every fact
 * below is in the PDF, except the module names, which come from the course itself.
 * `course` and `research` are optional.
 */
export const credentials = [
  {
    id: "inria-scikit-learn",
    title: "Machine Learning in Python with scikit-learn",
    provider: "Inria",
    issuer: "France Université Numérique (FUN MOOC)",
    recipient: "Bushra Khandoker",
    type: "Achievement badge (Open Badge)",
    issued: "2026-12-19",
    duration: "Approximately 36 hours",
    assessment: "Graded quizzes and programming exercises",
    passMark: "At least 60% overall",
    summary:
      "An assessed introduction to predictive modelling with scikit-learn, covering the design, evaluation and interpretation of machine learning pipelines. Developed by members of the scikit-learn development team at Inria, the course emphasises practical implementation and critical evaluation of model behaviour.",
    view: "https://openbadgefactory.com/obv3/credentials/99a018f9ac50b85db0e06aee24ae1843e3fc8dc2",
    verify: "https://openbadgefactory.com/validator?id=99a018f9ac50b85db0e06aee24ae1843e3fc8dc2",
    pdf: "/credentials/Bushra-Khandoker-Inria-scikit-learn-badge.pdf",
    art,
    artSm,
    still,
    alt: "The official badge: a blue and navy shield with a red star and a red ribbon that reads Achievement, inside a ring of red stars. Above it, Full course. Below it, FUN.",
    course: {
      modules: ["Predictive modelling pipeline", "Selecting the best model", "Hyperparameter tuning", "Linear models", "Decision tree models", "Ensemble of models", "Evaluating model performance"],
      // `modules` counts from 1 and says where in the course a stage is taught.
      stages: [
        { label: "Dataset", text: "Separate the target from the inputs, see which columns are numbers and which are categories, and set test rows aside before making any choice.", terms: ["Numerical and categorical data", "Train and test split"], modules: [1] },
        { label: "Preprocessing", text: "Scale the numbers and encode the categories inside a scikit-learn pipeline. Each step then learns from the training rows only, and nothing leaks in from the test rows.", terms: ["Feature scaling", "Categorical encoding", "Pipelines", "Data leakage"], modules: [1] },
        { label: "Model selection", text: "Compare against a simple baseline first. Linear and logistic regression are easy to read. Trees split the data by rules, random forests average many trees, and gradient boosting adds trees that correct the ones before.", terms: ["Linear and logistic regression", "Decision trees", "Random forests", "Gradient boosting"], modules: [2, 4, 5, 6] },
        { label: "Hyperparameter tuning", text: "Settings such as tree depth or regularisation strength are not learned from the data. Grid or random search tries them, using the training rows only.", terms: ["Grid search", "Random search", "Regularisation"], modules: [3] },
        { label: "Cross-validation", text: "Repeat the split several times. The spread of the scores shows how much a result depends on one lucky split. An outer loop keeps tuning and scoring apart.", terms: ["Repeated splits", "Nested cross-validation", "Score variability"], modules: [2, 3, 7] },
        { label: "Evaluation", text: "Pick measures that fit the question: precision and recall for classes, absolute or squared error for numbers. A large gap between training and validation scores is a sign of overfitting.", terms: ["Classification metrics", "Regression metrics", "Generalisation", "Overfitting"], modules: [2, 7] },
        { label: "Interpretation", text: "Coefficients describe the model, not causes. When inputs are related, they can share or hide each other’s weight, so they need careful reading.", terms: ["Coefficients", "Related inputs", "Failure modes"], modules: [4] },
      ],
    },
    research: {
      text: "My interest in machine learning centres on understanding where predictive systems fail, how evaluation choices influence conclusions, and how models behave beyond aggregate performance measures. This training strengthened my methodological foundation in model selection, validation and performance evaluation.",
      links: [
        { state: "Completed", title: "Wine quality classification", to: "/projects/wine-quality", text: "The same methods in scikit-learn: duplicates removed before splitting, scaling fitted inside each fold, and three classifiers compared by recall as well as accuracy." },
        { state: "Completed", title: "Diffusion denoising", to: "/research/diffusion", text: "Evaluation beyond an average: the model with the lower overall error made larger errors on the strokes at two of three noise levels." },
        { state: "Ongoing", title: "BRFSS health survey models", to: "/research/brfss", text: "A literature review on outcomes, predictors and validation splits. No model has been trained yet. A logistic regression baseline is planned." },
      ],
    },
  },
];

export const credentialOf = (id) => credentials.find((c) => c.id === id);
export const issuedOn = (c, day = "numeric") => new Date(c.issued).toLocaleDateString("en-GB", { day, month: "long", year: "numeric", timeZone: "UTC" });
