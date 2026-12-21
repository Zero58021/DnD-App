import { useState, useEffect, useRef } from 'react';

export const LocalInput = ({ value, onChange, type, blurOnEnter, ...props }) => {
  const [localValue, setLocalValue] = useState(value);
  const [syncTick, setSyncTick] = useState(0);
  const localValueRef = useRef(value);
  const committedValueRef = useRef(value);
  const isDirtyRef = useRef(false);
  const isFocusedRef = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (isFocusedRef.current && isDirtyRef.current) {
      return;
    }
    setLocalValue(value);
    localValueRef.current = value;
    committedValueRef.current = value;
    isDirtyRef.current = false;
  }, [value, syncTick]);

  useEffect(() => {
    return () => {
      if (isDirtyRef.current && localValueRef.current !== committedValueRef.current && onChangeRef.current) {
        onChangeRef.current({ target: { value: localValueRef.current } });
      }
    };
  }, []);

  if (type === 'checkbox' || type === 'radio' || type === 'file') {
    return <input type={type} checked={props.checked} value={value} onChange={onChange} {...props} />;
  }

  return (
    <input
      type={type}
      {...props}
      value={localValue !== undefined && localValue !== null ? localValue : ''}
      onFocus={(e) => {
        isFocusedRef.current = true;
        if (props.onFocus) props.onFocus(e);
      }}
      onChange={(e) => {
        const nextVal = e.target.value;
        localValueRef.current = nextVal;
        isDirtyRef.current = true;
        setLocalValue(nextVal);
      }}
      onBlur={(e) => {
        isFocusedRef.current = false;
        const currentLocal = localValueRef.current;
        if (isDirtyRef.current && currentLocal !== committedValueRef.current && onChangeRef.current) {
          isDirtyRef.current = false;
          committedValueRef.current = currentLocal;
          onChangeRef.current({ ...e, target: { ...e.target, value: currentLocal } });
          setSyncTick(t => t + 1);
        }
        if (props.onBlur) props.onBlur(e);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && blurOnEnter !== false) {
          e.target.blur();
        }
        if (props.onKeyDown) props.onKeyDown(e);
      }}
    />
  );
};

export const LocalTextarea = ({ value, onChange, ...props }) => {
  const [localValue, setLocalValue] = useState(value);
  const [syncTick, setSyncTick] = useState(0);
  const localValueRef = useRef(value);
  const committedValueRef = useRef(value);
  const isDirtyRef = useRef(false);
  const isFocusedRef = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (isFocusedRef.current && isDirtyRef.current) {
      return;
    }
    setLocalValue(value);
    localValueRef.current = value;
    committedValueRef.current = value;
    isDirtyRef.current = false;
  }, [value, syncTick]);

  useEffect(() => {
    return () => {
      if (isDirtyRef.current && localValueRef.current !== committedValueRef.current && onChangeRef.current) {
        onChangeRef.current({ target: { value: localValueRef.current } });
      }
    };
  }, []);

  return (
    <textarea
      {...props}
      value={localValue !== undefined && localValue !== null ? localValue : ''}
      onFocus={(e) => {
        isFocusedRef.current = true;
        if (props.onFocus) props.onFocus(e);
      }}
      onChange={(e) => {
        const nextVal = e.target.value;
        localValueRef.current = nextVal;
        isDirtyRef.current = true;
        setLocalValue(nextVal);
      }}
      onBlur={(e) => {
        isFocusedRef.current = false;
        const currentLocal = localValueRef.current;
        if (isDirtyRef.current && currentLocal !== committedValueRef.current && onChangeRef.current) {
          isDirtyRef.current = false;
          committedValueRef.current = currentLocal;
          onChangeRef.current({ ...e, target: { ...e.target, value: currentLocal } });
          setSyncTick(t => t + 1);
        }
        if (props.onBlur) props.onBlur(e);
      }}
    />
  );
};
