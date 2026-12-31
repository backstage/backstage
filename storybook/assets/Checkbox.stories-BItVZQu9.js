import{j as e,p as m}from"./iframe-CwWUWm1g.js";import{T as l}from"./TestRouter-eA-EAEkk.js";import{C as r}from"./Checkbox-4SXY93o5.js";import{F as p}from"./Flex-g6AORJgJ.js";import{L as u}from"./Link-j9bBUkYW.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C2_WtRPq.js";import"./BUIProvider-BNSYUh1v.js";import"./Checkbox-BSrLiPrb.js";import"./utils-D7nbKrI_.js";import"./useObjectRef-C68pJqtT.js";import"./FieldError-CpWpVS-h.js";import"./Text-DQ-42SdM.js";import"./Hidden-BUGSwUl5.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./Form-B8guApj9.js";import"./useFormValidation-BC_osfdk.js";import"./useFocusRing-G-yx658D.js";import"./Label-DthpEucm.js";import"./useField-2z1nt46U.js";import"./useLabel-T72Tfjzj.js";import"./useLabels-BoECRFNF.js";import"./useToggle-Bc3AmE-7.js";import"./useFormReset-Clfh7wlV.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./getMetaValue-C3VdDk0h.js";import"./useSlot-CIP90YlO.js";import"./useToggleState-CfgTrrWq.js";import"./useControlledState-DAmgUGCS.js";import"./useHover-Dh4ML6J6.js";import"./VisuallyHidden-D4Bh4sNW.js";import"./index-BPbKNnGu.js";import"./useLink-D76Jos3u.js";import"./getNodeText-CRVFphNL.js";import"./BUIRoutingProvider-DyDD-lQx.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
