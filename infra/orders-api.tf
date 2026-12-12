# Identidad con la que orders-api invoca notifications-lambda al crear una orden.
# Solo puede invocar esta función. La access key NO se crea aquí, para que el
# secreto no quede en el estado de Terraform: se genera en la consola de IAM y
# se carga en Minikube como el Secret "orders-api-aws" (ver docs/avance-final.md).
resource "aws_iam_user" "orders_api" {
  name = "${local.nombre}-orders-api"
}

resource "aws_iam_user_policy" "orders_api_invoke" {
  name = "invocar-notifications-lambda"
  user = aws_iam_user.orders_api.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "lambda:InvokeFunction"
      Resource = aws_lambda_function.notifications.arn
    }]
  })
}
