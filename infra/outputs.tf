output "function_name" {
  value = aws_lambda_function.notifications.function_name
}

output "function_arn" {
  value = aws_lambda_function.notifications.arn
}

output "cuenta" {
  value = data.aws_caller_identity.yo.account_id
}

output "alarma_errores" {
  value = aws_cloudwatch_metric_alarm.errores.alarm_name
}

output "sns_alarmas_arn" {
  value = aws_sns_topic.alarmas.arn
}

output "log_group" {
  value = local.log_group_lambda
}

output "orders_api_user" {
  description = "Usuario IAM con el que orders-api invoca la Lambda"
  value       = aws_iam_user.orders_api.name
}
