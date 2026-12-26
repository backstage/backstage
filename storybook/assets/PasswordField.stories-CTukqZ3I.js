import{aD as V,r as P,aE as q,j as e,p as N}from"./iframe-CD2zXzcs.js";import{d as E}from"./useObjectRef-DJRh9JGT.js";import{$ as T}from"./Button-BB9k1ggQ.js";import{$ as k}from"./Input-DvwOjczd.js";import{$ as C}from"./TextField-B7GXGiTC.js";import{h as A,F as B,O as v}from"./index-BspdXi3g.js";import{F as D}from"./FieldLabel-Dgia-LFp.js";import{F as O}from"./FieldError-BiXKWF8h.js";import{$ as H}from"./Form-B7GEKlDv.js";import{F as U}from"./Flex-DLiP0fu5.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-Cj-oO68f.js";import"./Label-ChYh3kUK.js";import"./Hidden-CrgFtWjX.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./number-D1CSN5V1.js";import"./I18nProvider-C7ftY33w.js";import"./useButton-DKhLijhh.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./getMetaValue-mx_gdn-H.js";import"./useFocusRing-W3-tBIz4.js";import"./useHover-B3zKue9k.js";import"./FieldError-DZpOcghp.js";import"./Text-BRGDf89B.js";import"./Autocomplete-Yp-3bB0I.js";import"./keyboard-CSdOPl3x.js";import"./useEvent-D-5YRUsj.js";import"./useLocalizedStringFormatter-DJWG3Vhf.js";import"./useControlledState-CRXFSynv.js";import"./useTextField-DKtq2jTo.js";import"./useField-CoyaFY-a.js";import"./useFormReset-CmlNva1e.js";import"./useFormValidation-UnarOL8N.js";const X={"bui-PasswordField":"_bui-PasswordField_ip954_20","bui-PasswordFieldInput":"_bui-PasswordFieldInput_ip954_27","bui-PasswordFieldInputWrapper":"_bui-PasswordFieldInputWrapper_ip954_40","bui-PasswordFieldIcon":"_bui-PasswordFieldIcon_ip954_67","bui-PasswordFieldVisibility":"_bui-PasswordFieldVisibility_ip954_129"},Y=V()({styles:X,classNames:{root:"bui-PasswordField",inputWrapper:"bui-PasswordFieldInputWrapper",input:"bui-PasswordFieldInput",inputIcon:"bui-PasswordFieldIcon",inputVisibility:"bui-PasswordFieldVisibility"},bg:"consumer",propDefs:{size:{dataAttribute:!0,default:"small"},className:{},icon:{},placeholder:{},label:{},description:{},secondaryLabel:{}}}),t=P.forwardRef((r,j)=>{const{ownProps:I,restProps:o,dataAttributes:d}=q(Y,r),{classes:n,label:w,icon:h,secondaryLabel:S,placeholder:W,description:_}=I;P.useEffect(()=>{!w&&!o["aria-label"]&&!o["aria-labelledby"]&&console.warn("PasswordField requires either a visible label, aria-label, or aria-labelledby for accessibility")},[w,o["aria-label"],o["aria-labelledby"]]);const $=S||(o.isRequired?"Required":null),[p,z]=P.useState(!1),L=E(o.id);return e.jsxs(C,{className:n.root,...d,type:"password",...o,id:L,ref:j,children:[e.jsx(D,{label:w,secondaryLabel:$,description:_,descriptionSlot:"description"}),e.jsxs("div",{className:n.inputWrapper,"data-size":d["data-size"],children:[h&&e.jsx("div",{className:n.inputIcon,"data-size":d["data-size"],"aria-hidden":"true",children:h}),e.jsx(k,{className:n.input,...h&&{"data-icon":!0},placeholder:W,type:p?"text":"password"}),e.jsx(T,{"data-size":d["data-size"],"data-variant":"tertiary","aria-label":p?"Hide value":"Show value","aria-controls":L,"aria-expanded":p,onPress:()=>z(R=>!R),className:n.inputVisibility,children:p?e.jsx(A,{}):e.jsx(B,{})})]}),e.jsx(O,{})]})});t.displayName="PasswordField";t.__docgenInfo={description:`A text input for password entry with a toggleable visibility button, integrated label, and inline error display.

@public`,methods:[],displayName:"PasswordField",props:{size:{required:!1,tsType:{name:"union",raw:"'small' | 'medium' | Partial<Record<Breakpoint, 'small' | 'medium'>>",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"},{name:"Partial",elements:[{name:"Record",elements:[{name:"union",raw:"'initial' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'",elements:[{name:"literal",value:"'initial'"},{name:"literal",value:"'xs'"},{name:"literal",value:"'sm'"},{name:"literal",value:"'md'"},{name:"literal",value:"'lg'"},{name:"literal",value:"'xl'"}]},{name:"union",raw:"'small' | 'medium'",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"}]}],raw:"Record<Breakpoint, 'small' | 'medium'>"}],raw:"Partial<Record<Breakpoint, 'small' | 'medium'>>"}]},description:`The size of the password field
@defaultValue 'medium'`},className:{required:!1,tsType:{name:"string"},description:""},icon:{required:!1,tsType:{name:"ReactNode"},description:"An icon to render before the input"},placeholder:{required:!1,tsType:{name:"string"},description:"Text to display in the input when it has no value"},label:{required:!1,tsType:{name:"FieldLabelProps['label']",raw:"FieldLabelProps['label']"},description:""},description:{required:!1,tsType:{name:"FieldLabelProps['description']",raw:"FieldLabelProps['description']"},description:""},secondaryLabel:{required:!1,tsType:{name:"FieldLabelProps['secondaryLabel']",raw:"FieldLabelProps['secondaryLabel']"},description:""}},composes:["Omit"]};const a=N.meta({title:"Backstage UI/PasswordField",component:t,argTypes:{isRequired:{control:"boolean"},icon:{control:"object"}}}),s=a.story({args:{name:"secret",placeholder:"Enter a secret",style:{maxWidth:"300px"}}}),u=a.story({args:{...s.input.args},render:r=>e.jsxs(U,{direction:"row",gap:"4",style:{width:"100%",maxWidth:"600px"},children:[e.jsx(t,{...r,size:"small",icon:e.jsx(v,{})}),e.jsx(t,{...r,size:"medium",icon:e.jsx(v,{})})]})}),m=a.story({args:{...s.input.args,defaultValue:"https://example.com"}}),i=a.story({args:{...s.input.args,label:"Label"}}),c=a.story({args:{...i.input.args,description:"Description"}}),b=a.story({args:{...i.input.args,isRequired:!0}}),g=a.story({args:{...s.input.args,isDisabled:!0}}),l=a.story({args:{...s.input.args},render:r=>e.jsx(t,{...r,size:"small",icon:e.jsx(v,{})})}),f=l.extend({args:{isDisabled:!0}}),y=a.story({args:{...i.input.args},render:r=>e.jsx(H,{validationErrors:{secret:"Invalid secret"},children:e.jsx(t,{...r})})}),x=a.story({args:{...i.input.args,validate:r=>r==="admin"?"Nice try!":null}}),F=a.story({render:()=>e.jsxs(e.Fragment,{children:[e.jsx(D,{htmlFor:"custom-field",id:"custom-field-label",label:"Custom Field"}),e.jsx(t,{id:"custom-field","aria-labelledby":"custom-field-label",name:"custom-field",defaultValue:"Custom Field"})]})});s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    name: 'secret',
    placeholder: 'Enter a secret',
    style: {
      maxWidth: '300px'
    }
  }
})`,...s.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: args => <Flex direction="row" gap="4" style={{
    width: '100%',
    maxWidth: '600px'
  }}>
      <PasswordField {...args} size="small" icon={<RiSparklingLine />} />
      <PasswordField {...args} size="medium" icon={<RiSparklingLine />} />
    </Flex>
})`,...u.input.parameters?.docs?.source}}};m.input.parameters={...m.input.parameters,docs:{...m.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    defaultValue: 'https://example.com'
  }
})`,...m.input.parameters?.docs?.source}}};i.input.parameters={...i.input.parameters,docs:{...i.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    label: 'Label'
  }
})`,...i.input.parameters?.docs?.source}}};c.input.parameters={...c.input.parameters,docs:{...c.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    description: 'Description'
  }
})`,...c.input.parameters?.docs?.source}}};b.input.parameters={...b.input.parameters,docs:{...b.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    isRequired: true
  }
})`,...b.input.parameters?.docs?.source}}};g.input.parameters={...g.input.parameters,docs:{...g.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    isDisabled: true
  }
})`,...g.input.parameters?.docs?.source}}};l.input.parameters={...l.input.parameters,docs:{...l.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: args => <PasswordField {...args} size="small" icon={<RiSparklingLine />} />
})`,...l.input.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`WithIcon.extend({
  args: {
    isDisabled: true
  }
})`,...f.parameters?.docs?.source}}};y.input.parameters={...y.input.parameters,docs:{...y.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args
  },
  render: args => <Form validationErrors={{
    secret: 'Invalid secret'
  }}>
      <PasswordField {...args} />
    </Form>
})`,...y.input.parameters?.docs?.source}}};x.input.parameters={...x.input.parameters,docs:{...x.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    validate: value => value === 'admin' ? 'Nice try!' : null
  }
})`,...x.input.parameters?.docs?.source}}};F.input.parameters={...F.input.parameters,docs:{...F.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <>
      <FieldLabel htmlFor="custom-field" id="custom-field-label" label="Custom Field" />
      <PasswordField id="custom-field" aria-labelledby="custom-field-label" name="custom-field" defaultValue="Custom Field" />
    </>
})`,...F.input.parameters?.docs?.source}}};const $e=["Default","Sizes","DefaultValue","WithLabel","WithDescription","Required","Disabled","WithIcon","DisabledWithIcon","ShowError","Validation","CustomField"];export{F as CustomField,s as Default,m as DefaultValue,g as Disabled,f as DisabledWithIcon,b as Required,y as ShowError,u as Sizes,x as Validation,c as WithDescription,l as WithIcon,i as WithLabel,$e as __namedExportsOrder};
