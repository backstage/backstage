import{j as e,p as m}from"./iframe-BQijJ9-k.js";import{T as l}from"./TestRouter-DHejMsMX.js";import{C as r}from"./Checkbox-DQ3vQVlX.js";import{F as p}from"./Flex-o0QKqyli.js";import{L as u}from"./Link-DRUH9ICX.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DC4ICdv5.js";import"./BUIProvider-BDKuD02b.js";import"./Checkbox-CXi0oF_K.js";import"./utils-yf_V4vf2.js";import"./useObjectRef-Bj0NYKXY.js";import"./FieldError-BDFAfB9v.js";import"./Text-CjlfHrEA.js";import"./Hidden-94En2gfb.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./Form-BtTJ14jK.js";import"./useFormValidation-Dv6BjgY0.js";import"./useFocusRing-64vOhNoL.js";import"./Label-R4P5q3yg.js";import"./useField-DrDyU4xN.js";import"./useLabel-DTcPSjUS.js";import"./useLabels-DmcuRGG6.js";import"./useToggle-DfSagpp0.js";import"./useFormReset-tQ6hd5Bl.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./getMetaValue-yeooMvCv.js";import"./useSlot-BVVneXyM.js";import"./useToggleState-BS5InxwG.js";import"./useControlledState-Bk2X0dYt.js";import"./useHover-BOfuEraN.js";import"./VisuallyHidden-CyZp66nJ.js";import"./index-BXTg2Gdz.js";import"./useLink-Dt1VotqG.js";import"./getNodeText-CgSisMo1.js";import"./BUIRoutingProvider-Dcp5pTM5.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
