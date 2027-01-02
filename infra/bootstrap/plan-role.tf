data "aws_iam_policy_document" "github_plan_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:pushkqr@108482093/prejoin-prep@1500259586:pull_request"]
    }
  }
}

data "aws_iam_policy_document" "github_plan_permissions" {
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }

  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.state.arn}/pipeline/terraform.tfstate"]
  }

  statement {
    actions   = ["s3:GetObject", "s3:DeleteObject", "s3:PutObject"]
    resources = ["${aws_s3_bucket.state.arn}/pipeline/terraform.tfstate.tflock"]
  }

  statement {
    actions   = ["s3:Get*", "s3:ListBucket"]
    resources = ["arn:aws:s3:::pushkqr-prejoin-uploads"]
  }

  statement {
    actions   = ["sqs:GetQueueAttributes", "sqs:ListQueueTags"]
    resources = ["arn:aws:sqs:ap-south-1:${data.aws_caller_identity.current.account_id}:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["dynamodb:Describe*", "dynamodb:ListTagsOfResource"]
    resources = ["arn:aws:dynamodb:ap-south-1:${data.aws_caller_identity.current.account_id}:table/pushkqr-prejoin-table"]
  }

  statement {
    actions   = ["sns:GetTopicAttributes", "sns:ListTagsForResource"]
    resources = ["arn:aws:sns:ap-south-1:${data.aws_caller_identity.current.account_id}:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["lambda:Get*", "lambda:List*"]
    resources = ["*"]
  }

  statement {
    actions   = ["logs:DescribeLogGroups", "logs:ListTagsForResource"]
    resources = ["*"]
  }

  statement {
    actions   = ["cloudwatch:DescribeAlarms", "cloudwatch:ListTagsForResource"]
    resources = ["arn:aws:cloudwatch:ap-south-1:${data.aws_caller_identity.current.account_id}:alarm:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["iam:GetRole", "iam:GetRolePolicy", "iam:ListRolePolicies", "iam:ListAttachedRolePolicies"]
    resources = ["arn:aws:iam::${data.aws_caller_identity.current.account_id}:role/pushkqr-prejoin-lambda-role"]
  }
}

resource "aws_iam_role_policy" "github_plan_permissions_policy" {
  name   = "pushkqr-prejoin-github-plan-policy"
  role   = aws_iam_role.github_plan.id
  policy = data.aws_iam_policy_document.github_plan_permissions.json
}

resource "aws_iam_role" "github_plan" {
  name               = "pushkqr-prejoin-github-plan"
  assume_role_policy = data.aws_iam_policy_document.github_plan_trust.json
}
