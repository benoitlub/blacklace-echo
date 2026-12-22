-- One counter per UTC day and event. No raw event log, identifiers or personal fields.
CREATE TABLE IF NOT EXISTS visitor_daily_counts (
  day TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN (
    'island/entry', 'rotas/view', 'max/view', 'max/radio-on',
    'max/cocktail', 'refuge/view', 'refuge/dialogue', 'qa/probe'
  )),
  n INTEGER NOT NULL CHECK (n BETWEEN 1 AND 20000),
  PRIMARY KEY (day, event)
) WITHOUT ROWID;

