import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-BFv1KBRp.js";import{T as y}from"./TestRouter-DxD6WZD4.js";import{P as l}from"./PluginHeader-DrZ8iN_r.js";import{C as p}from"./Container-DvgmkXGw.js";import{T as t}from"./Text-jEnYvG4g.js";import{B as j}from"./BUIProvider-JHfFPaLN.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DhlBhLYj.js";import"./index-F5Z7CdUs.js";import"./utils-BeXR6yW7.js";import"./useObjectRef-CwKriYXh.js";import"./useCollection-C0R-mtuD.js";import"./CollectionBuilder-DjvLRScM.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./Hidden-BXeSsnUB.js";import"./keyboard-DTejeXiH.js";import"./getMetaValue-wJYx8Y2w.js";import"./FocusScope-6V3KuAlg.js";import"./useEvent-B_O6AS8A.js";import"./useFocusRing-BtxMrs4Y.js";import"./I18nProvider-BJd2_UjS.js";import"./usePress-DAa9TE0W.js";import"./textSelection-D8Et-JPN.js";import"./useControlledState-DyVL--oe.js";import"./Link-g_7xvIHH.js";import"./useLink-Cs6LbA-0.js";import"./useHover-5yLYWVSb.js";import"./useLocalizedStringFormatter-edVEQ9Pz.js";import"./Button-jGe_TcnO.js";import"./Label-BWX2huP6.js";import"./useLabel-B42r5W8T.js";import"./useLabels-B7pOfBFj.js";import"./number-DO4mQ6LA.js";import"./useButton-Cty3_2Fs.js";import"./Menu-kSWjtcHz.js";import"./Autocomplete-CPP2g-LV.js";import"./useLoadMoreSentinel-DgIAWMFo.js";import"./Input-DtocqcLj.js";import"./ListBox-DaLP8Unf.js";import"./SelectionIndicator-Ci3y4BB6.js";import"./Separator-Ca1UvbFG.js";import"./Text-BR4A0IVh.js";import"./useListState-Dxa2FtHE.js";import"./Dialog-2Rtkx2hm.js";import"./Heading-Bwp5VF38.js";import"./useOverlayTriggerState-CnMZFSTY.js";import"./VisuallyHidden-vZYRGWlG.js";import"./animation-FJIYDZX_.js";import"./SearchField-CK2q-igS.js";import"./FieldError-eRSuw9aN.js";import"./Form-atPaLSMK.js";import"./useFormValidation-BdhLEP9E.js";import"./useTextField-DF2CJyAW.js";import"./useField-CUnL-MfR.js";import"./useFormReset-Bawhk7yk.js";import"./Virtualizer-OPuXqcuH.js";import"./useFilter-CxN5pTYB.js";import"./getNodeText-DUPQpEsc.js";import"./BUIRoutingProvider-CfG8YzFY.js";import"./Link-DCdOWla6.js";import"./Tooltip-DBpxHjTr.js";import"./useTooltipTriggerState-CDTx7dki.js";import"./VisuallyHidden-BnrHjvZG.js";import"./Tabs-t8Lin1hD.js";import"./useHasTabbableChild-DbAd8Cm6.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
