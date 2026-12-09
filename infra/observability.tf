locals {
  log_group_lambda = "/aws/lambda/${aws_lambda_function.notifications.function_name}"
}

resource "aws_sns_topic" "alarmas" {
  name = "${local.nombre}-alarmas"
}

resource "aws_sns_topic_subscription" "correo" {
  count     = nonsensitive(var.alarma_email != "") ? 1 : 0
  topic_arn = aws_sns_topic.alarmas.arn
  protocol  = "email"
  endpoint  = var.alarma_email
}

resource "aws_cloudwatch_metric_alarm" "errores" {
  alarm_name        = "${local.nombre}-errores"
  alarm_description = "notifications-lambda (${terraform.workspace}) tuvo errores al ejecutarse."

  namespace   = "AWS/Lambda"
  metric_name = "Errors"
  dimensions = {
    FunctionName = aws_lambda_function.notifications.function_name
  }

  statistic           = "Sum"
  period              = 60
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = var.alarma_umbral_errores
  treat_missing_data  = "notBreaching"

  alarm_actions = [aws_sns_topic.alarmas.arn]
  ok_actions    = [aws_sns_topic.alarmas.arn]
}

resource "aws_cloudwatch_query_definition" "errores" {
  name            = "orderflow/${terraform.workspace}/errores"
  log_group_names = [local.log_group_lambda]

  query_string = <<-EOT
    fields @timestamp, @message
    | filter @message like /Exception/
    | sort @timestamp desc
  EOT
}

resource "aws_cloudwatch_query_definition" "duracion" {
  name            = "orderflow/${terraform.workspace}/duracion"
  log_group_names = [local.log_group_lambda]

  query_string = <<-EOT
    filter @type = "REPORT"
    | stats avg(@duration), max(@duration)
  EOT
}

resource "aws_cloudwatch_query_definition" "invocaciones" {
  name            = "orderflow/${terraform.workspace}/invocaciones"
  log_group_names = [local.log_group_lambda]

  query_string = <<-EOT
    filter @type = "REPORT"
    | stats count(*) by bin(1m)
  EOT
}
