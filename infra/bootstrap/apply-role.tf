data "aws_iam_policy_document" "github_apply_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = ["${aws_iam_openid_connect_provider.github.arn}"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:pushkqr@108482093/prejoin-prep@1500259586:ref:refs/heads/main"]
    }
  }
}

data "aws_iam_policy_document" "github_apply_permissions" {
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }

  statement {
    actions   = ["s3:PutObject", "s3:GetObject"]
    resources = ["${aws_s3_bucket.state.arn}/pipeline/terraform.tfstate"]
  }

  statement {
    actions   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.state.arn}/pipeline/terraform.tfstate.tflock"]
  }

  statement {
    actions   = ["s3:*"]
    resources = ["arn:aws:s3:::pushkqr-prejoin-uploads"]
  }

  statement {
    actions   = ["sqs:*"]
    resources = ["arn:aws:sqs:ap-south-1:${data.aws_caller_identity.current.account_id}:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["dynamodb:*"]
    resources = ["arn:aws:dynamodb:ap-south-1:${data.aws_caller_identity.current.account_id}:table/pushkqr-prejoin-table"]
  }

  statement {
    actions   = ["sns:*"]
    resources = ["arn:aws:sns:ap-south-1:${data.aws_caller_identity.current.account_id}:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["lambda:*"]
    resources = ["arn:aws:lambda:ap-south-1:${data.aws_caller_identity.current.account_id}:function:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["lambda:*EventSourceMapping*", "lambda:ListTags"]
    resources = ["*"]
  }

  statement {
    actions   = ["logs:*"]
    resources = ["arn:aws:logs:ap-south-1:${data.aws_caller_identity.current.account_id}:log-group:/aws/lambda/pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["logs:DescribeLogGroups"]
    resources = ["*"]
  }

  statement {
    actions   = ["cloudwatch:*"]
    resources = ["arn:aws:cloudwatch:ap-south-1:${data.aws_caller_identity.current.account_id}:alarm:pushkqr-prejoin-*"]
  }

  statement {
    actions   = ["iam:GetRole", "iam:GetRolePolicy", "iam:ListRolePolicies", "iam:ListAttachedRolePolicies", "iam:PutRolePolicy", "iam:DeleteRolePolicy", "iam:UpdateAssumeRolePolicy", "iam:PassRole"]
    resources = ["arn:aws:iam::${data.aws_caller_identity.current.account_id}:role/pushkqr-prejoin-lambda-role"]
  }
}

resource "aws_iam_role" "github_apply" {
  name               = "pushkqr-prejoin-github-apply"
  assume_role_policy = data.aws_iam_policy_document.github_apply_trust.json
}

resource "aws_iam_role_policy" "github_apply_role_policy" {
  name   = "pushkqr-prejoin-github-apply-policy"
  role   = aws_iam_role.github_apply.id
  policy = data.aws_iam_policy_document.github_apply_permissions.json
}
