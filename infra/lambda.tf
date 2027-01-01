data "aws_iam_policy_document" "role_policy" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}


data "aws_iam_policy_document" "allow_actions" {
  statement {
    actions   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"]
    resources = [aws_sqs_queue.queue.arn]

  }

  statement {
    actions   = ["dynamodb:GetItem", "dynamodb:PutItem"]
    resources = [aws_dynamodb_table.ref_table.arn]
  }

  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.uploads.arn}/*"]

  }

  statement {
    actions   = ["textract:DetectDocumentText"]
    resources = ["*"]
  }

  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.lambda_logs.arn}:*"]
  }

}

data "archive_file" "lambda_zip" {
  type             = "zip"
  source_file      = "${path.module}/../upload-parser/dist/index.cjs"
  output_path      = "${path.module}/../upload-parser/dist/lambda.zip"
  output_file_mode = "0644"
}


resource "aws_iam_role" "consumer_lambda_role" {
  name               = "pushkqr-prejoin-lambda-role"
  assume_role_policy = data.aws_iam_policy_document.role_policy.json
}

resource "aws_iam_role_policy" "allow_actions_policy" {
  name   = "pushkqr-prejoin-lambda-policy"
  role   = aws_iam_role.consumer_lambda_role.id
  policy = data.aws_iam_policy_document.allow_actions.json
}

resource "aws_cloudwatch_log_group" "lambda_logs" {
  name              = "/aws/lambda/pushkqr-prejoin-lambda"
  retention_in_days = 14
}

resource "aws_lambda_function" "consumer" {
  function_name    = "pushkqr-prejoin-lambda"
  role             = aws_iam_role.consumer_lambda_role.arn
  runtime          = "nodejs24.x"
  handler          = "index.handler"
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  timeout          = 20
  memory_size      = 256
  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.ref_table.name
    }
  }
}

resource "aws_lambda_event_source_mapping" "queue_to_lamdba" {
  event_source_arn = aws_sqs_queue.queue.arn
  function_name    = aws_lambda_function.consumer.arn
  batch_size       = 1
}
