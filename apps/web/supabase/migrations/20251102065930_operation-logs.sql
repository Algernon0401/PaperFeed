CREATE TYPE public.operation_feature AS ENUM ('api_key');
CREATE TYPE public.operation_type AS ENUM ('create', 'update', 'delete');

-- creat log table
CREATE TABLE public.operation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature public.operation_feature NOT NULL,
  operation public.operation_type NOT NULL,
  object_name TEXT NOT NULL,
  object_id UUID NOT NULL,
  operation_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  operator UUID  REFERENCES auth.users(id) ON DELETE SET NULL,
  operator_name TEXT,
  remarks TEXT
);

-- INDEX
CREATE INDEX idx_operation_logs_feature_time ON public.operation_logs(feature, operation_time);
CREATE INDEX idx_operation_logs_operator ON public.operation_logs(operator);
CREATE INDEX idx_operation_logs_object_id ON public.operation_logs(object_id);

CREATE OR REPLACE FUNCTION public.log_api_key_operations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- Declare variable: Store the operator name (prioritize email; if there is no email, take the name in user_metadata)
  op_name TEXT;
BEGIN
  -- To obtain the operator's name: Query from the auth.users table, prioritizing email (unique and stable)
  SELECT
    COALESCE(
      email,
      'Unknown User'
    ) INTO op_name
  FROM auth.users
  WHERE id = auth.uid();

  --INSERT
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.operation_logs (
      feature, operation, object_name, object_id, operator, operator_name, remarks
    ) VALUES (
      'api_key',
      'create',
      NEW.display_name,
      NEW.id,
      auth.uid(),
      op_name,
      ''
    );
    RETURN NEW;

  -- UPDATE
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO public.operation_logs (
      feature, operation, object_name, object_id, operator, operator_name, remarks
    ) VALUES (
      'api_key',
      'update',
      NEW.display_name,
      NEW.id,
      auth.uid(),
      op_name,
      'display_name from「' || OLD.display_name || '」to「' || NEW.display_name || '」，priority from「' || OLD.priority || '」to「' || NEW.priority || '」'
    );
    RETURN NEW;

  -- DELETE
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.operation_logs (
      feature, operation, object_name, object_id, operator, operator_name, remarks
    ) VALUES (
      'api_key',
      'delete',
      OLD.display_name,
      OLD.id,
      auth.uid(),
      op_name,
      ''
    );
    RETURN OLD;
  END IF;
END;
$$;


-- Trigger
CREATE TRIGGER log_api_key_create
AFTER INSERT ON public.openai_api_configs
FOR EACH ROW EXECUTE FUNCTION public.log_api_key_operations();

CREATE TRIGGER log_api_key_update
AFTER UPDATE ON public.openai_api_configs
FOR EACH ROW EXECUTE FUNCTION public.log_api_key_operations();

CREATE TRIGGER log_api_key_delete
AFTER DELETE ON public.openai_api_configs
FOR EACH ROW EXECUTE FUNCTION public.log_api_key_operations();