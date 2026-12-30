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

}


resource "aws_iam_role" "consumer_lambda_role" {
  name               = "pushkqr_prejoin_lambda_role"
  assume_role_policy = data.aws_iam_policy_document.role_policy.json
}

resource "aws_iam_role_policy" "allow_actions_policy" {
  name   = "allow_actions_policy"
  role   = aws_iam_role.consumer_lambda_role.id
  policy = data.aws_iam_policy_document.allow_actions.json
}
