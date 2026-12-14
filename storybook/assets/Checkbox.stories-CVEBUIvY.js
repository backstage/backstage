import{j as e,p as m}from"./iframe-D67aw3Li.js";import{T as l}from"./TestRouter-B2Yt4JwH.js";import{C as r}from"./Checkbox-D_5Iq4fF.js";import{F as p}from"./Flex-CRU06mGn.js";import{L as u}from"./Link-CuaK4G7_.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BtXVHX1Z.js";import"./BUIProvider-B-mcGw7P.js";import"./Checkbox-Cw2qQDD1.js";import"./utils-DRb9aJws.js";import"./useObjectRef-e7rBfUPJ.js";import"./FieldError-CfrQPz9t.js";import"./Text-LbNH5eUg.js";import"./Hidden-BjsKWBoL.js";import"./useFocusRing-BMSgxXCE.js";import"./Form-BBrRao7x.js";import"./useFormValidation-CgJBA2ru.js";import"./Label-BtNbF6bG.js";import"./useField-B9NZ-Opq.js";import"./useLabel-D_59008U.js";import"./useLabels-DEnQVAHq.js";import"./useToggle-C4vf7upK.js";import"./useFormReset-Dyi0yCq-.js";import"./usePress-BZW3N-l3.js";import"./textSelection-CW86P7W5.js";import"./getMetaValue-Dx0ybEQ7.js";import"./useSlot-CTYWnyVO.js";import"./useToggleState-CIorZ09v.js";import"./useControlledState-BNnTBjpA.js";import"./useHover-DovdLoWK.js";import"./VisuallyHidden-CMgQJKix.js";import"./index-Bc2jwloZ.js";import"./useLink-DIXqYoXY.js";import"./getNodeText-crr3mIz8.js";import"./BUIRoutingProvider-_r07RzAP.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const N=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,N as __namedExportsOrder};
