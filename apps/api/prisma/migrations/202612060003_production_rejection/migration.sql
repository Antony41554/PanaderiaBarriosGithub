-- A completely rejected batch produces no commercial lot. Preserve the batch
-- and its rejection without fabricating apt inventory or a positive receipt.
ALTER TABLE produccion DROP CONSTRAINT produccion_integrity_check;
ALTER TABLE produccion ADD CONSTRAINT produccion_integrity_check CHECK (
 total > 0 AND good >= 0 AND rejected >= 0 AND total = good + rejected AND remaining BETWEEN 0 AND good AND
 ((kind='COMERCIAL' AND remaining=0 AND "futureNeedId" IS NULL AND ((good>0 AND "lotId" IS NOT NULL) OR (good=0 AND "lotId" IS NULL))) OR
  (kind='FUTURO' AND "futureNeedId" IS NOT NULL AND "lotId" IS NULL))
);
