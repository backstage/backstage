import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CKNy6aGM.js";import{T as y}from"./TestRouter-D14fQWn0.js";import{P as l}from"./PluginHeader-DQFFXDUQ.js";import{C as p}from"./Container-CERdgi7a.js";import{T as t}from"./Text-BV_cUalD.js";import{B as j}from"./BUIProvider-BJ3u6x_Y.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DF_PWSq3.js";import"./index-BNvWvIs0.js";import"./utils-75NEmdQi.js";import"./useObjectRef-C-5JtxzV.js";import"./useCollection-Dr3Xbe_f.js";import"./useFocusRing-cyKP6M4h.js";import"./Hidden-COjCjqpM.js";import"./keyboard-Dtxrz7v8.js";import"./getMetaValue-J7iAOG7w.js";import"./FocusScope-B7Xofo-U.js";import"./useEvent-B4qS2khl.js";import"./I18nProvider-BUyGKFuJ.js";import"./usePress-CZB9NiP0.js";import"./textSelection-BmWFCMoV.js";import"./useControlledState-BcsFVVkk.js";import"./Link-2hq54uMn.js";import"./useLink-8MGc_J3p.js";import"./useHover-DdHbntX2.js";import"./useLocalizedStringFormatter-Dn2W4nx_.js";import"./Button-C38E5Xw8.js";import"./Label-Bc9gNGTW.js";import"./useLabel-CWVEEvCP.js";import"./useLabels-D8Tot-nq.js";import"./number-xzsMVIgj.js";import"./useButton-z3jC2Er-.js";import"./Menu-Dzz0Mbz9.js";import"./Autocomplete-PHKplMHI.js";import"./useLoadMoreSentinel-9GJL_20S.js";import"./Input-CzExoKiK.js";import"./ListBox-BdJg6-JS.js";import"./SelectionIndicator-CH15wmZO.js";import"./Text-Dpi-FiyH.js";import"./useListState-BTWf2_rt.js";import"./Dialog-CIjVhs58.js";import"./Heading-BzT_W6Tj.js";import"./useOverlayTriggerState-BI-JEyUk.js";import"./VisuallyHidden-Cr_1xA2f.js";import"./animation-x0RlwI42.js";import"./SearchField-C0kWt__u.js";import"./FieldError-Bd5LKR9n.js";import"./Form-BZorKivr.js";import"./useFormValidation-B-gCMkZA.js";import"./useTextField-CMdJmaAz.js";import"./useField-CH-7fGU6.js";import"./useFormReset-2fuQT93q.js";import"./Virtualizer-cFPymYo-.js";import"./useFilter-CiT5CGz_.js";import"./getNodeText-DZYEJeM9.js";import"./BUIRoutingProvider-D9kT_k1t.js";import"./Link-CmaWe-7i.js";import"./Tooltip-b7os_yT4.js";import"./useTooltipTriggerState-AzEbcS4K.js";import"./VisuallyHidden-B8a5Kymn.js";import"./Tabs-DqTG1gnH.js";import"./useHasTabbableChild-C-rd2fP1.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
