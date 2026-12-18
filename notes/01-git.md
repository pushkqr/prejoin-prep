# Git Fundamentals

Git is a source control tool which helps to manage, monitor and effectively resolve issues in shared workspaces/repositories.

The goal of this section was to understand conflicts, how to resolve them, opening PRs and different ways to merge these said PRs, rebase and how it works and functions.

Some issues encountered were DevTools like Git were installed on an HDD which hit its read/write limit due to many applications employing it at the same time due to which basic commands like `git status` were hung up, the final solution was to have the drive slow down and move Git and required DevTools into the SSD. During this move, one of the git commands was not terminated resulting in a stale index.lock, which prompted to check which active git commands are running so as to not interfere and once verified, the stale index.lock was removed and the repo was ready to use again. In the conflict drill, instead of creating 2 branches from the same main, one of the branches was pointing to the old main, while the second branch was pointing to first branch since `git switch -c conf/test2` without any specified branch defaulted to the current branch and that was  `conf/test1`, thus conflict was never bound to happen. The fix being, created the branches properly pointing at the same head and then proceeded with creating a conflict.
