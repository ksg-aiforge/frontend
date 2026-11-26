import {
  Flex,
  Skeleton as MantineSkeleton,
  SkeletonProps as MantineSkeletonProps,
} from '@mantine/core';

import classes from './skeleton.module.css';

export type SkeletonProps = MantineSkeletonProps;

export const Skeleton: React.FC<SkeletonProps> = ({ ...rest }) => {
  return (
    <Flex
      gap={4}
      className={classes.container}
      direction={'column'}
      w="100%"
      h="100%"
    >
      <MantineSkeleton
        classNames={{ root: classes.root }}
        height="100%"
        radius={4}
      />
    </Flex>
  );
};
