terraform {
  required_version = ">= 1.11"

  # Estado remoto compartido, con bloqueo nativo de S3 (sin DynamoDB).
  # Con workspaces, el estado queda en env:/<workspace>/orderflow/notifications.tfstate
  backend "s3" {
    bucket       = "tfstate-orderflow-720238108007"
    key          = "orderflow/notifications.tfstate"
    region       = "us-east-2"
    use_lockfile = true
    encrypt      = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = local.tags
  }
}

locals {
  nombre = "${var.prefijo}-${terraform.workspace}"
  tags   = {
    proyecto = "orderflow"
    servicio = "notifications-lambda"
    curso    = "devops-2026"
    ambiente = terraform.workspace
  }
}

data "aws_caller_identity" "yo" {}

resource "aws_iam_role" "lambda" {
  name = "${local.nombre}-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "logs" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_function" "notifications" {
  function_name    = local.nombre
  role             = aws_iam_role.lambda.arn
  runtime          = "java21"
  handler          = "mx.edu.orderflow.notifications.Handler::handleRequest"
  filename         = var.jar
  source_code_hash = filebase64sha256(var.jar)
  memory_size      = var.memoria
  timeout          = var.timeout

  depends_on = [
    aws_iam_role_policy_attachment.logs,
    aws_cloudwatch_log_group.notifications,
  ]
}
